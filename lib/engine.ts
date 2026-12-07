import fs from "fs";
import { fairProb, feedFor, latestPrice, parseOracle, priceAt, used } from "./oracle";
import { neon } from "@neondatabase/serverless";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { Keypair, PublicKey } from "@solana/web3.js";
import { LIVE, chain } from "./onchain";

export type Side = "yes" | "no";
export type Bet = { id?: string; fee?: number; u: string; who: string; side: Side; amt: number; shares: number; t: number; sig?: string; wallet?: string };
export type Market = { id: string; q: string; src: string; tag: string; closes: number; creator: string; y: number; n: number; bets: Bet[]; hist: { t: number; p: number }[]; status: "open" | "proposed" | "final"; prop?: Side; until?: number; disputes: number; res?: Side; chainId?: string; chainPending?: boolean; oracle?: { pair: string; feed: string; threshold: number; dir: "above" | "below"; source?: string }; oraclePrice?: number; resolvedAt?: number; rolling?: string; resolveSig?: string };
type User = { name: string; email: string; salt: string; hash: string; bal: number; pub: string; secret: string; bio: string; joined: number; faucet: number; funded?: number; refs?: number; seen?: number; verified?: boolean; vtoken?: string; vcode?: string; vexp?: number; rtoken?: string; rexp?: number; wd?: { t: number; to: string; amt: number; status: string }[] };
type DB = { sessions: Record<string, string>; users: Record<string, User>; markets: Record<string, Market>; n: number };

const F = "data.json", g = globalThis as any;
const db: DB = g.__db ?? (g.__db = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, "utf8")) : { sessions: {}, users: {}, markets: {}, n: 0 });
const sql = process.env.DATABASE_URL ? neon(process.env.DATABASE_URL, { fetchOptions: { cache: "no-store" } }) : null;
let dirty = false;
let loadedAt = 0;
let active = 0; // requests currently mutating data: never reload under them
export const begin = () => { active++; };
export const end = () => { active = Math.max(0, active - 1); };
const save = () => { if (sql) dirty = true; else fs.writeFileSync(F, JSON.stringify(db)); };
db.sessions ||= {};
for (const k of Object.keys(db.users)) if (!(db.users[k] as any).email) delete db.users[k]; // drop pre-auth demo users
const DISPUTE = Number(process.env.DISPUTE_SEC || 120) * 1000;

const SRC = () => (process.env.PYTH_API_KEY ? "Pyth" : "Coinbase");
export const price = (m: Market) => m.n / (m.y + m.n);
export const vol = (m: Market) => m.bets.reduce((s, b) => s + Math.abs(b.amt), 0);

function settle(m: Market) {
  if (m.status === "proposed" && m.until && Date.now() > m.until) {
    m.status = "final"; m.res = m.prop; m.resolvedAt = Date.now(); if (LIVE && m.chainId) m.chainPending = true;
    for (const b of m.bets) if (b.side === m.res) db.users[b.u].bal += b.shares;
    save();
  }
  return m;
}
export const getMarket = (id: string) => db.markets[id];
export const listMarkets = () => Object.values(db.markets).sort((a, b) => vol(b) - vol(a) || b.hist[0].t - a.hist[0].t);
export const getUser = (uid?: string) => (uid ? db.users[uid] : undefined);
// Stateless signed sessions: any server can verify the cookie without reading the database.
const mac = (uid: string) => createHmac("sha256", process.env.SESSION_SECRET || process.env.DATABASE_URL || "dev-secret").update(uid).digest("hex").slice(0, 40);
const sign = (uid: string) => uid + "." + mac(uid);
// Wallet keys are encrypted at rest (AES-256-GCM). The key comes from KEY_SECRET, or DATABASE_URL if unset.
const ek = () => createHash("sha256").update(process.env.KEY_SECRET || process.env.DATABASE_URL || "dev-secret").digest();
const enc = (t: string) => { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", ek(), iv), body = Buffer.concat([c.update(t, "utf8"), c.final()]); return "enc:" + Buffer.concat([iv, c.getAuthTag(), body]).toString("base64"); };
const dec = (t: string) => { if (!t.startsWith("enc:")) return t; const b = Buffer.from(t.slice(4), "base64"), d = createDecipheriv("aes-256-gcm", ek(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8"); };
function migrateKeys() { for (const u of Object.values(db.users)) if (u.secret && !u.secret.startsWith("enc:")) { u.secret = enc(u.secret); save(); } }
export const sessionUser = (tok?: string) => {
  const [uid, sig] = (tok || "").split(".");
  if (!uid || !sig || sig.length !== 40 || !timingSafeEqual(Buffer.from(mac(uid)), Buffer.from(sig))) return undefined;
  return db.users[uid] ? uid : undefined;
};
const hash = (pw: string, salt: string) => scryptSync(pw, salt, 32).toString("hex");
function session(uid: string) { return sign(uid); }
export function signup(email: string, name: string, pw: string, ref?: string) {
  email = (email || "").trim().toLowerCase(); name = (name || "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Enter a valid email");
  if (name.length < 2 || name.length > 20) throw new Error("Name must be 2 to 20 characters");
  if ((pw || "").length < 8) throw new Error("Password needs 8+ characters");
  if (Object.values(db.users).some((u) => u.email === email)) throw new Error("Email already registered");
  const uid = randomBytes(4).toString("hex"), kp = Keypair.generate(), salt = randomBytes(16).toString("hex");
  db.users[uid] = { name, email, salt, hash: hash(pw, salt), bal: 100, pub: kp.publicKey.toBase58(), secret: enc(Buffer.from(kp.secretKey).toString("base64")), bio: "", joined: Date.now(), faucet: Date.now(), funded: 100 };
  const rf = ref ? db.users[ref] : undefined; // invite bonus: $50 each
  if (rf && ref !== uid) { rf.bal += 50; rf.funded = (rf.funded ?? 100) + 50; rf.refs = (rf.refs || 0) + 1; db.users[uid].bal += 50; db.users[uid].funded = 150; }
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
  u.bal += 100; u.funded = (u.funded ?? 100) + 100; u.faucet = Date.now(); save();
}
export function setProfile(uid: string, name: string, bio: string) {
  name = (name || "").trim(); if (name.length < 2 || name.length > 20) throw new Error("Name must be 2 to 20 characters");
  db.users[uid].name = name; db.users[uid].bio = (bio || "").slice(0, 160); save();
}
export function userStats(uid: string) {
  const ms = Object.values(db.markets), bets = ms.flatMap((m) => m.bets.filter((b) => b.u === uid).map((b) => ({ ...b, m }))), done = bets.filter((b) => b.m.status === "final" && b.amt > 0);
  return { trades: bets.length, volume: bets.reduce((s, b) => s + Math.abs(b.amt), 0), winRate: done.length ? done.filter((b) => b.side === b.m.res).length / done.length : null, created: ms.filter((m) => m.creator === uid), bets: bets.slice(-10).reverse() };
}
export function leaderboard() {
  const mark: Record<string, number> = {}, trades: Record<string, number> = {};
  for (const m of Object.values(db.markets)) {
    const p = price(m);
    for (const b of m.bets) {
      trades[b.u] = (trades[b.u] || 0) + 1;
      if (m.status !== "final") mark[b.u] = (mark[b.u] || 0) + b.shares * (b.side === "yes" ? p : 1 - p); // open positions at today's price
    }
  }
  return Object.entries(db.users).filter(([id]) => trades[id]).map(([id, u]) => {
    const value = u.bal + (mark[id] || 0);
    return { id, name: u.name, trades: trades[id], value, profit: value - (u.funded ?? 100) };
  }).sort((a, b) => b.profit - a.profit).slice(0, 50);
}
export const stats = () => ({ users: Object.keys(db.users).length, markets: Object.keys(db.markets).length, trades: Object.values(db.markets).reduce((s, m) => s + m.bets.length, 0) });

export async function createMarket(uid: string, b: { q: string; src: string; tag: string; days: number; auto?: boolean }) {
  if (!b.q || b.q.length < 8) throw new Error("Question too short");
  if (/https?:\/\/|\b(fuck|shit|porn|xxx|casino|viagra)\b/i.test(b.q)) throw new Error("Please keep questions clean and link-free");
  if (Object.values(db.markets).filter((x) => x.creator === uid && x.hist[0].t > Date.now() - 864e5).length >= 10) throw new Error("Daily limit reached: 10 new markets per day");
  const id = Date.now().toString(36) + randomBytes(2).toString("hex");
  const m: Market = { id, q: b.q.slice(0, 200), src: (b.src || "Creator").slice(0, 120), tag: b.tag || "other", closes: Date.now() + Math.max(0.0035, +b.days || 7) * 864e5, creator: uid, y: 100, n: 100, bets: [], hist: [{ t: Date.now(), p: 0.5 }], status: "open", disputes: 0 };
  const o = b.auto ? parseOracle(b.q) : null;
  if (o) { m.oracle = { ...o, source: SRC() }; m.src = `${SRC()} ${o.pair} price at close (${o.dir === "above" ? "at or above" : "below"} $${o.threshold.toLocaleString("en-US")} = YES)`; }
  if (o) { try { const p = await fairProb(o.pair, o.feed, o.threshold, o.dir, m.closes); m.y = 200 * (1 - p); m.n = 200 * p; m.hist = [{ t: Date.now(), p }]; } catch (e: any) { console.log("fair odds unavailable:", e.message); } } // start at realistic odds, not 50/50
  if (LIVE) m.chainId = await chain.createMarket(m.q, m.closes, price(m));
  db.markets[id] = m; save(); return m;
}

export async function trade(uid: string, id: string, side: Side, amt: number) {
  const u = db.users[uid], m = getMarket(id);
  if (!m) throw new Error("Market not found");
  if (m.status !== "open") throw new Error("Trading closed");
  if (Date.now() >= m.closes) throw new Error("This market has closed for trading");
  if (!(amt > 0) || amt > u.bal) throw new Error("Not enough balance");
  if (LIVE && !m.chainId) { // starter and hourly markets go on-chain the moment someone first trades them
    if (m.closes - Date.now() < 6 * 60e3) throw new Error("This market closes too soon to open on-chain trading");
    const cid = await chain.createMarket(m.q, m.closes, price(m));
    const mm = db.markets[id]; if (!mm) throw new Error("Please try again");
    mm.chainId = mm.chainId || cid; // if another trader got there first, use theirs
    save();
  }
  let shares: number, sig = "", wallet = "", pYes = -1, fee = 0;
  if (LIVE && db.markets[id]?.chainId) { const r = await chain.buy(dec(u.secret), db.markets[id].chainId!, side, amt); shares = r.shares; sig = r.sig; wallet = r.wallet; pYes = r.pYes; fee = r.fee; }
  else {
    const k = m.y * m.n;
    if (side === "yes") { shares = m.y + amt - k / (m.n + amt); m.y = k / (m.n + amt); m.n += amt; }
    else { shares = m.n + amt - k / (m.y + amt); m.n = k / (m.y + amt); m.y += amt; }
  }
  // Re-resolve after any await: the in-memory data may have been reloaded while the chain call ran.
  const u2 = db.users[uid], m2 = db.markets[id];
  if (!u2 || !m2) throw new Error("Please try again");
  if (pYes >= 0) { m2.y = 200 * (1 - pYes); m2.n = 200 * pYes; }
  u2.bal -= amt; m2.bets.push({ id: randomBytes(6).toString("hex"), u: uid, who: u2.name, side, amt, shares, t: Date.now(), sig, wallet, fee }); m2.hist.push({ t: Date.now(), p: price(m2) });
  save(); return { shares, sig, wallet };
}

export function propose(uid: string, id: string, side: Side) {
  const m = getMarket(id);
  if (!m || m.creator !== uid) throw new Error("Only the creator can resolve");
  if (m.oracle) throw new Error("This market resolves automatically from a live price feed");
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
const stripBets = (m: Market) => { const { bets, ...rest } = m; return rest; };
const entities = () => {
  const m = new Map<string, any>();
  for (const [id, u] of Object.entries(db.users)) m.set("u:" + id, u);
  for (const [id, x] of Object.entries(db.markets)) { m.set("m:" + id, stripBets(x)); for (const b of x.bets) m.set(`b:${id}:${b.id}`, b); } // every trade is its own row
  for (const [t, uid] of Object.entries(db.sessions)) m.set("s:" + t, uid);
  return m;
};
// Every user, market and session is its own row, and a save only writes rows that changed,
// so concurrent serverless instances can no longer overwrite each other's data.
export async function hydrate() {
  if (!sql) { migrateKeys(); Object.values(db.markets).forEach(settle); await rollingSweep();
  await oracleSweep(); return; }
  let legacy: any = null;
  if (active === 0) { // always read fresh data at the start of a request
    await sql`CREATE TABLE IF NOT EXISTS kv (k text PRIMARY KEY, v jsonb NOT NULL)`;
    const rows: any[] = await sql`SELECT k, v FROM kv`;
    for (const k of Object.keys(db)) delete (db as any)[k];
    Object.assign(db, { sessions: {}, users: {}, markets: {}, n: 0 });
    base = new Map();
    const pending: { mid: string; b: any; k?: string }[] = [];
    for (const r of rows) {
      if (r.k === "db") { legacy = r.v; continue; }
      const id = r.k.slice(2);
      if (r.k.startsWith("u:")) db.users[id] = r.v;
      else if (r.k.startsWith("s:")) db.sessions[id] = r.v;
      else if (r.k.startsWith("m:")) {
        const { bets = [], ...rest } = r.v;
        db.markets[id] = { ...rest, bets: [] } as any;
        // if old rows still embed trades, remember the full row so the next save rewrites it without them
        base.set(r.k, JSON.stringify(bets.length ? r.v : rest));
        bets.forEach((b: any, i: number) => pending.push({ mid: id, b: { ...b, id: b.id || `old-${b.t}-${i}` } }));
        continue;
      } else if (r.k.startsWith("b:")) { pending.push({ mid: r.k.split(":")[1], b: r.v, k: r.k }); continue; }
      base.set(r.k, JSON.stringify(r.v));
    }
    const seen = new Set<string>();
    for (const p of pending) {
      const m = db.markets[p.mid], key = p.mid + ":" + p.b.id;
      if (!m || seen.has(key)) continue;
      seen.add(key); m.bets.push(p.b);
      if (p.k) base.set(p.k, JSON.stringify(p.b));
    }
    for (const m of Object.values(db.markets)) m.bets.sort((a, b) => a.t - b.t);
    if (legacy) { // one-time import of the old single-record format
      for (const [id, u] of Object.entries(legacy.users || {})) if (!db.users[id]) db.users[id] = u as any;
      for (const [id, x] of Object.entries(legacy.markets || {})) if (!db.markets[id]) db.markets[id] = { ...(x as any), bets: ((x as any).bets || []).map((b: any, i: number) => ({ ...b, id: b.id || `old-${b.t}-${i}` })) };
      for (const [t, uid] of Object.entries(legacy.sessions || {})) if (!db.sessions[t]) db.sessions[t] = uid as any;
      dirty = true;
    }
    loadedAt = Date.now();
  }
  migrateKeys();
  seedIfEmpty();
  Object.values(db.markets).forEach(settle);
  await rollingSweep();
  await oracleSweep();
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
        const rsig = await chain.resolve(m.chainId, m.res); const cur = db.markets[m.id]; if (cur) { cur.chainPending = false; cur.resolveSig = rsig; } save();
        for (const uid of new Set(m.bets.filter((b) => b.side === m.res).map((b) => b.u))) { try { await chain.claim(dec(db.users[uid].secret), m.chainId); } catch (e: any) { console.log("claim failed:", e.message); } }
      } catch (e: any) { console.log("on-chain resolve pending:", e.message); }
    }
  }
}

export function verifyCode(uid: string, code: string) {
  const u = db.users[uid];
  if (!u || !u.vcode || (u.vexp || 0) < Date.now() || u.vcode !== code.trim()) throw new Error("That code is wrong or expired");
  u.verified = true; save();
}

export async function dbCounts() {
  if (!sql) return null;
  const rows: any[] = await sql`SELECT left(k, 1) AS t, count(*)::int AS n FROM kv GROUP BY 1`;
  return Object.fromEntries(rows.map((r) => [r.t, r.n])); // u users, m markets, b trades, s sessions
}

export function positions(uid: string) {
  const out: any[] = [];
  for (const m of Object.values(db.markets)) {
    const p = price(m);
    for (const side of ["yes", "no"] as Side[]) {
      const bs = m.bets.filter((b) => b.u === uid && b.side === side);
      if (!bs.length) continue;
      const cost = bs.reduce((s, b) => s + b.amt, 0), shares = bs.reduce((s, b) => s + b.shares, 0), open = m.status !== "final";
      out.push({ id: m.id, q: m.q, side, cost, shares, open, res: m.res, value: open ? shares * (side === "yes" ? p : 1 - p) : m.res === side ? shares : 0 });
    }
  }
  return out.sort((a, b) => Number(b.open) - Number(a.open) || b.cost - a.cost);
}

// Settles price markets automatically from the Pyth price at the exact close time.
export async function oracleSweep() {
  for (const m0 of Object.values(db.markets)) {
    if (!m0.oracle || m0.status !== "open" || Date.now() < m0.closes) continue;
    try {
      const price = await priceAt(m0.oracle.feed, Math.floor(m0.closes / 1000), m0.oracle.pair);
      const m = db.markets[m0.id];
      if (!m || m.status !== "open" || !m.oracle) continue; // re-check after the await
      m.oraclePrice = price;
      if (used.source) m.oracle.source = used.source; // record the source that actually settled it
      m.prop = (m.oracle.dir === "above" ? price >= m.oracle.threshold : price < m.oracle.threshold) ? "yes" : "no";
      m.status = "proposed"; m.until = Date.now() - 1; settle(m); // pays winners immediately
    } catch (e: any) { console.log("oracle pending:", e.message); }
  }
}

// Sell part or all of a position back to the market at the current price.
export async function sell(uid: string, id: string, side: Side, frac: number) {
  const u = db.users[uid], m = getMarket(id);
  if (!u || !m) throw new Error("Market not found");
  if (m.status !== "open" || Date.now() >= m.closes) throw new Error("Trading is closed");
  const held = m.bets.filter((b) => b.u === uid && b.side === side).reduce((s, b) => s + b.shares, 0);
  const shares = held * Math.min(1, Math.max(0, frac));
  if (!(shares > 0.0001)) throw new Error("You don't hold any " + side.toUpperCase() + " shares here");
  let proceeds: number, sig = "", wallet = "", pYes = -1, fee = 0;
  if (LIVE && m.chainId) { const r = await chain.sell(dec(u.secret), m.chainId, side, shares); proceeds = r.proceeds; sig = r.sig; wallet = r.wallet; pYes = r.pYes; fee = r.fee; }
  else {
    const k = m.y * m.n, A = (side === "yes" ? m.y : m.n) + shares, B = side === "yes" ? m.n : m.y;
    proceeds = ((A + B) - Math.sqrt(Math.max(0, (A + B) ** 2 - 4 * (A * B - k)))) / 2;
    if (side === "yes") { m.y = A - proceeds; m.n = B - proceeds; } else { m.n = A - proceeds; m.y = B - proceeds; }
  }
  const u2 = db.users[uid], m2 = db.markets[id];
  if (!u2 || !m2) throw new Error("Please try again");
  if (pYes >= 0) { m2.y = 200 * (1 - pYes); m2.n = 200 * pYes; }
  u2.bal += proceeds;
  m2.bets.push({ id: randomBytes(6).toString("hex"), u: uid, who: u2.name, side, amt: -proceeds, shares: -shares, t: Date.now(), sig, wallet, fee });
  m2.hist.push({ t: Date.now(), p: price(m2) });
  save(); return { proceeds, sig, wallet };
}

export function trend(days = 7) {
  const day = 864e5, start = new Date().setHours(0, 0, 0, 0) - (days - 1) * day;
  const rows = Array.from({ length: days }, (_, i) => ({ d: new Date(start + i * day).toLocaleDateString("en-US", { month: "short", day: "numeric" }), users: 0, trades: 0, volume: 0 }));
  const at = (t: number) => Math.floor((t - start) / day);
  for (const u of Object.values(db.users)) { const r = rows[at(u.joined)]; if (r) r.users++; }
  for (const m of Object.values(db.markets)) for (const b of m.bets) { const r = rows[at(b.t)]; if (r) { r.trades++; r.volume += Math.abs(b.amt); fees += b.fee || 0; } }
  return rows;
}
export function onchain() {
  const items: any[] = [], markets: any[] = [], wallets = new Set<string>(); let volume = 0, fees = 0;
  for (const m of Object.values(db.markets)) {
    if (m.chainId) markets.push({ id: m.id, q: m.q, pda: m.chainId.split("|")[1] });
    for (const b of m.bets) if (b.sig || (m.chainId && b.wallet)) { items.push({ ...b, q: m.q, mid: m.id }); if (b.wallet) wallets.add(b.wallet); volume += Math.abs(b.amt); }
  }
  items.sort((a, b) => b.t - a.t);
  return { items: items.slice(0, 50), trades: items.length, wallets: wallets.size, volume, fees, markets };
}
// Resolved markets the user traded since they last dismissed the banner.
export function results(uid: string) {
  const since = db.users[uid].seen ?? db.users[uid].joined, out: any[] = [];
  for (const m of Object.values(db.markets)) {
    if (m.status !== "final" || !m.resolvedAt || m.resolvedAt <= since) continue;
    const mine = m.bets.filter((b) => b.u === uid); if (!mine.length) continue;
    const cost = mine.reduce((s, b) => s + b.amt, 0), payout = mine.filter((b) => b.side === m.res).reduce((s, b) => s + b.shares, 0);
    out.push({ id: m.id, q: m.q, res: m.res, net: payout - cost });
  }
  return out;
}
export function ack(uid: string) { db.users[uid].seen = Date.now(); save(); }

// Keeps hourly "above $X at HH:00 UTC" markets open for BTC, ETH and SOL, so something always resolves soon.
let lastRolling = 0;
export async function rollingSweep() {
  if (Date.now() - lastRolling < 60000) return;
  lastRolling = Date.now();
  const now = Date.now(), H = 36e5, slot = Math.ceil((now + 25 * 6e4) / H) * H, hh = String(new Date(slot).getUTCHours()).padStart(2, "0");
  for (const [key, label, step] of [["btc", "Bitcoin", 100], ["eth", "Ethereum", 10], ["sol", "Solana", 1]] as [string, string, number][]) {
    const id = "r" + key + slot.toString(36);
    if (db.markets[id]) continue;
    try {
      const [pair, feed] = feedFor(key), thr = Math.round((await latestPrice(feed, pair)) / step) * step;
      if (db.markets[id] || !(thr > 0)) continue;
      db.markets[id] = { id, q: `Will ${label} be above $${thr.toLocaleString("en-US")} at ${hh}:00 UTC?`, src: `${used.source || SRC()} ${pair} price at close (at or above $${thr.toLocaleString("en-US")} = YES)`, tag: "crypto", closes: slot, creator: "house", y: 100, n: 100, bets: [], hist: [{ t: now, p: 0.5 }], status: "open", disputes: 0, oracle: { pair, feed, threshold: thr, dir: "above", source: used.source || SRC() }, rolling: key };
      save();
    } catch (e: any) { dbg.rollingError = e.message; console.log("rolling market skipped:", e.message); }
  }
}

export const dbg: { rollingError: string } = { rollingError: "" };
