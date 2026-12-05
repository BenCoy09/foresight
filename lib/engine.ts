import fs from "fs";
import { neon } from "@neondatabase/serverless";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { Keypair, PublicKey } from "@solana/web3.js";
import { LIVE, chain } from "./onchain";

export type Side = "yes" | "no";
export type Bet = { u: string; who: string; side: Side; amt: number; shares: number; t: number; sig?: string; wallet?: string };
export type Market = { id: string; q: string; src: string; tag: string; closes: number; creator: string; y: number; n: number; bets: Bet[]; hist: { t: number; p: number }[]; status: "open" | "proposed" | "final"; prop?: Side; until?: number; disputes: number; res?: Side; chainId?: string; chainPending?: boolean };
type User = { name: string; email: string; salt: string; hash: string; bal: number; pub: string; secret: string; bio: string; joined: number; faucet: number; verified?: boolean; vtoken?: string; vcode?: string; vexp?: number; rtoken?: string; rexp?: number; wd?: { t: number; to: string; amt: number; status: string }[] };
type DB = { sessions: Record<string, string>; users: Record<string, User>; markets: Record<string, Market>; n: number };

const F = "data.json", g = globalThis as any;
const db: DB = g.__db ?? (g.__db = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, "utf8")) : { sessions: {}, users: {}, markets: {}, n: 0 });
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL) : null;
let dirty = false;
let loadedAt = 0;
let active = 0; // requests currently mutating data: never reload under them
export const begin = () => { active++; };
export const end = () => { active = Math.max(0, active - 1); };
const save = () => { if (sql) dirty = true; else fs.writeFileSync(F, JSON.stringify(db)); };
db.sessions ||= {};
for (const k of Object.keys(db.users)) if (!(db.users[k] as any).email) delete db.users[k]; // drop pre-auth demo users
const DISPUTE = Number(process.env.DISPUTE_SEC || 120) * 1000;

export const price = (m: Market) => m.n / (m.y + m.n);
export const vol = (m: Market) => m.bets.reduce((s, b) => s + b.amt, 0);

function settle(m: Market) {
  if (m.status === "proposed" && m.until && Date.now() > m.until) {
    m.status = "final"; m.res = m.prop; if (LIVE && m.chainId) m.chainPending = true;
    for (const b of m.bets) if (b.side === m.res) db.users[b.u].bal += b.shares;
    save();
  }
  return m;
}
export const getMarket = (id: string) => db.markets[id];
export const listMarkets = () => Object.values(db.markets).sort((a, b) => vol(b) - vol(a) || b.hist[0].t - a.hist[0].t);
export const getUser = (uid?: string) => (uid ? db.users[uid] : undefined);
export const sessionUser = (tok?: string) => (tok ? db.sessions[tok] : undefined);
const hash = (pw: string, salt: string) => scryptSync(pw, salt, 32).toString("hex");
function session(uid: string) { const t = randomBytes(24).toString("hex"); db.sessions[t] = uid; save(); return t; }
export function signup(email: string, name: string, pw: string) {
  email = (email || "").trim().toLowerCase(); name = (name || "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a valid email");
  if (name.length < 2 || name.length > 20) throw new Error("Name must be 2 to 20 characters");
  if ((pw || "").length < 8) throw new Error("Password needs 8+ characters");
  if (Object.values(db.users).some((u) => u.email === email)) throw new Error("Email already registered");
  const uid = randomBytes(4).toString("hex"), kp = Keypair.generate(), salt = randomBytes(16).toString("hex");
  db.users[uid] = { name, email, salt, hash: hash(pw, salt), bal: 100, pub: kp.publicKey.toBase58(), secret: Buffer.from(kp.secretKey).toString("base64"), bio: "", joined: Date.now(), faucet: Date.now() };
  return { uid, token: session(uid) };
}
export function login(email: string, pw: string) {
  const e = (email || "").trim().toLowerCase(), f = Object.entries(db.users).find(([, u]) => u.email === e);
  if (!f || !timingSafeEqual(Buffer.from(hash(pw || "", f[1].salt)), Buffer.from(f[1].hash))) throw new Error("Wrong email or password");
  return { uid: f[0], token: session(f[0]) };
}
export const logout = (tok?: string) => { if (tok) { delete db.sessions[tok]; save(); } };
export function faucet(uid: string) {
  const u = db.users[uid], left = u.faucet + 864e5 - Date.now();
  if (left > 0) throw new Error(`Next claim in ${Math.ceil(left / 36e5)}h`);
  u.bal += 100; u.faucet = Date.now(); save();
}
export function setProfile(uid: string, name: string, bio: string) {
  name = (name || "").trim(); if (name.length < 2 || name.length > 20) throw new Error("Name must be 2 to 20 characters");
  db.users[uid].name = name; db.users[uid].bio = (bio || "").slice(0, 160); save();
}
export function userStats(uid: string) {
  const ms = Object.values(db.markets), bets = ms.flatMap((m) => m.bets.filter((b) => b.u === uid).map((b) => ({ ...b, m }))), done = bets.filter((b) => b.m.status === "final");
  return { trades: bets.length, volume: bets.reduce((s, b) => s + b.amt, 0), winRate: done.length ? done.filter((b) => b.side === b.m.res).length / done.length : null, created: ms.filter((m) => m.creator === uid), bets: bets.slice(-10).reverse() };
}
export const leaderboard = () =>
  Object.entries(db.users).map(([id, u]) => ({ id, name: u.name, bal: u.bal })).sort((a, b) => b.bal - a.bal).slice(0, 20);
export const stats = () => ({ users: Object.keys(db.users).length, markets: Object.keys(db.markets).length, trades: Object.values(db.markets).reduce((s, m) => s + m.bets.length, 0) });

export async function createMarket(uid: string, b: { q: string; src: string; tag: string; days: number }) {
  if (!b.q || b.q.length < 8) throw new Error("Question too short");
  const id = Date.now().toString(36) + randomBytes(2).toString("hex");
  const m: Market = { id, q: b.q.slice(0, 200), src: (b.src || "Creator").slice(0, 120), tag: b.tag || "other", closes: Date.now() + Math.max(0.0035, +b.days || 7) * 864e5, creator: uid, y: 100, n: 100, bets: [], hist: [{ t: Date.now(), p: 0.5 }], status: "open", disputes: 0 };
  if (LIVE) m.chainId = await chain.createMarket(m.q, m.closes);
  db.markets[id] = m; save(); return m;
}

export async function trade(uid: string, id: string, side: Side, amt: number) {
  const u = db.users[uid], m = getMarket(id);
  if (!m) throw new Error("Market not found");
  if (m.status !== "open") throw new Error("Trading closed");
  if (!(amt > 0) || amt > u.bal) throw new Error("Not enough balance");
  let shares: number, sig = "", wallet = "", pYes = -1;
  if (LIVE && m.chainId) { const r = await chain.buy(u.secret, m.chainId, side, amt); shares = r.shares; sig = r.sig; wallet = r.wallet; pYes = r.pYes; }
  else {
    const k = m.y * m.n;
    if (side === "yes") { shares = m.y + amt - k / (m.n + amt); m.y = k / (m.n + amt); m.n += amt; }
    else { shares = m.n + amt - k / (m.y + amt); m.n = k / (m.y + amt); m.y += amt; }
  }
  // Re-resolve after any await: the in-memory data may have been reloaded while the chain call ran.
  const u2 = db.users[uid], m2 = db.markets[id];
  if (!u2 || !m2) throw new Error("Please try again");
  if (pYes >= 0) { m2.y = 200 * (1 - pYes); m2.n = 200 * pYes; }
  u2.bal -= amt; m2.bets.push({ u: uid, who: u2.name, side, amt, shares, t: Date.now(), sig, wallet }); m2.hist.push({ t: Date.now(), p: price(m2) });
  save(); return { shares, sig, wallet };
}

export function propose(uid: string, id: string, side: Side) {
  const m = getMarket(id);
  if (!m || m.creator !== uid) throw new Error("Only the creator can resolve");
  if (m.status === "final") throw new Error("Already final");
  m.status = "proposed"; m.prop = side; m.until = Date.now() + DISPUTE; save();
}
export function dispute(uid: string, id: string) {
  const m = getMarket(id);
  if (!m || m.status !== "proposed") throw new Error("Nothing to dispute");
  if (!m.bets.some((b) => b.u === uid)) throw new Error("Only traders in this market can dispute");
  m.status = "open"; m.disputes++; m.prop = undefined; m.until = undefined; save();
}

const SEED: any[] = [["Will Bitcoin close above $150,000 before Jan 1, 2027?", "crypto", "Pyth price feed at close", 0.34], ["Will Solana trade above $400 before March 2027?", "crypto", "Pyth price feed at close", 0.28], ["Will OpenAI release a new flagship model before July 2027?", "tech", "Official OpenAI announcement", 0.62], ["Will the Lakers reach the 2027 NBA Finals?", "sports", "NBA official results", 0.12], ["Will the Fed cut interest rates at its next meeting?", "politics", "Federal Reserve statement", 0.57], ["Will Apple announce a foldable iPhone in 2027?", "tech", "Apple press release", 0.46]];
function seedIfEmpty() { if (Object.keys(db.markets).length === 0) { SEED.forEach(([q, tag, src, p], i) => { const id = String(i + 1); db.markets[id] = { id, q, src, tag, closes: Date.now() + (20 + i * 9) * 864e5, creator: "house", y: 200 - 200 * p, n: 200 * p, bets: [], hist: [{ t: Date.now() - 864e5, p: 0.5 }, { t: Date.now(), p }], status: "open", disputes: 0 }; }); save(); } }

const mkTok = () => randomBytes(20).toString("hex");
export function startVerify(uid: string) { const u = db.users[uid]; if (!u || u.verified) return null; u.vtoken ||= mkTok();
  if (!u.vcode || (u.vexp || 0) < Date.now()) { u.vcode = String(100000 + (randomBytes(4).readUInt32BE() % 900000)); u.vexp = Date.now() + 15 * 60e3; }
  save(); return { email: u.email, token: u.vtoken, code: u.vcode }; }
export function verifyEmail(tok: string) {
  const u = tok ? Object.values(db.users).find((x) => x.vtoken === tok) : undefined;
  if (!u) throw new Error("This link is invalid or has expired"); u.verified = true; save();
}
export function startReset(email: string) {
  const e = email.trim().toLowerCase(), u = Object.values(db.users).find((x) => x.email === e);
  if (!u) return null; u.rtoken = mkTok(); u.rexp = Date.now() + 36e5; save(); return { email: u.email, token: u.rtoken };
}
export function resetPassword(tok: string, pw: string) {
  if ((pw || "").length < 8) throw new Error("Password needs 8+ characters");
  const f = tok ? Object.entries(db.users).find(([, x]) => x.rtoken === tok && (x.rexp || 0) > Date.now()) : undefined;
  if (!f) throw new Error("This reset link is invalid or expired");
  const [uid, u] = f; u.salt = randomBytes(16).toString("hex"); u.hash = hash(pw, u.salt); u.rtoken = undefined; u.verified = true;
  for (const t of Object.keys(db.sessions)) if (db.sessions[t] === uid) delete db.sessions[t];
  save();
}
export function withdraw(uid: string, to: string, amt: number) {
  const u = db.users[uid];
  if (!u.verified) throw new Error("Verify your email before withdrawing");
  try { new PublicKey((to || "").trim()); } catch { throw new Error("That isn't a valid Solana address"); }
  if (!(amt >= 1)) throw new Error("Minimum withdrawal is $1");
  if (amt > u.bal) throw new Error("Amount exceeds your balance");
  u.bal -= amt; (u.wd ||= []).unshift({ t: Date.now(), to: to.trim(), amt, status: "Queued (devnet demo)" }); save();
}

let base = new Map<string, string>();
const entities = () => {
  const m = new Map<string, any>();
  for (const [id, u] of Object.entries(db.users)) m.set("u:" + id, u);
  for (const [id, x] of Object.entries(db.markets)) m.set("m:" + id, x);
  for (const [t, uid] of Object.entries(db.sessions)) m.set("s:" + t, uid);
  return m;
};
// Every user, market and session is its own row, and a save only writes rows that changed,
// so concurrent serverless instances can no longer overwrite each other's data.
export async function hydrate() {
  if (!sql) { Object.values(db.markets).forEach(settle); return; }
  let legacy: any = null;
  if (!dirty && active === 0 && Date.now() - loadedAt > 300) {
    await sql`CREATE TABLE IF NOT EXISTS kv (k text PRIMARY KEY, v jsonb NOT NULL)`;
    const rows: any[] = await sql`SELECT k, v FROM kv`;
    for (const k of Object.keys(db)) delete (db as any)[k];
    Object.assign(db, { sessions: {}, users: {}, markets: {}, n: 0 });
    base = new Map();
    for (const r of rows) {
      if (r.k === "db") { legacy = r.v; continue; }
      const id = r.k.slice(2);
      if (r.k.startsWith("u:")) db.users[id] = r.v; else if (r.k.startsWith("m:")) db.markets[id] = r.v; else if (r.k.startsWith("s:")) db.sessions[id] = r.v;
      base.set(r.k, JSON.stringify(r.v));
    }
    if (legacy) { // one-time import of the old single-record format
      for (const [id, u] of Object.entries(legacy.users || {})) if (!db.users[id]) db.users[id] = u as any;
      for (const [id, x] of Object.entries(legacy.markets || {})) if (!db.markets[id]) db.markets[id] = x as any;
      for (const [t, uid] of Object.entries(legacy.sessions || {})) if (!db.sessions[t]) db.sessions[t] = uid as any;
      dirty = true;
    }
    loadedAt = Date.now();
  }
  seedIfEmpty();
  Object.values(db.markets).forEach(settle);
  await flush();
  if (legacy) await sql`DELETE FROM kv WHERE k = 'db'`;
}
export async function flush() {
  if (!sql || !dirty) return;
  dirty = false;
  const cur = entities(), ops: any[] = [];
  for (const [k, v] of cur) { const j = JSON.stringify(v); if (base.get(k) !== j) { ops.push(sql`INSERT INTO kv (k, v) VALUES (${k}, ${j}::jsonb) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`); base.set(k, j); } }
  for (const k of [...base.keys()]) if (!cur.has(k)) { ops.push(sql`DELETE FROM kv WHERE k = ${k}`); base.delete(k); }
  await Promise.all(ops);
}
if (!sql) seedIfEmpty();

export async function chainSweep() {
  for (const m of Object.values(db.markets)) {
    if (m.chainPending && m.chainId && m.res) {
      try {
        await chain.resolve(m.chainId, m.res); const cur = db.markets[m.id]; if (cur) cur.chainPending = false; save();
        for (const uid of new Set(m.bets.filter((b) => b.side === m.res).map((b) => b.u))) { try { await chain.claim(db.users[uid].secret, m.chainId); } catch (e: any) { console.log("claim failed:", e.message); } }
      } catch (e: any) { console.log("on-chain resolve pending:", e.message); }
    }
  }
}

export function verifyCode(uid: string, code: string) {
  const u = db.users[uid];
  if (!u || !u.vcode || (u.vexp || 0) < Date.now() || u.vcode !== code.trim()) throw new Error("That code is wrong or expired");
  u.verified = true; save();
}
