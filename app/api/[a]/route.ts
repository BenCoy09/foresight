import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Connection, PublicKey } from "@solana/web3.js";
import * as E from "@/lib/engine";
import { draft } from "@/lib/draft";
import { chain, LIVE } from "@/lib/onchain";
import { mailReset, mailVerify } from "@/lib/mail";
const verifyMail = async (uid: string) => { const v = E.startVerify(uid); if (v) await mailVerify(v.email, v.code).catch((e) => console.log("mail error:", e.message)); };
export const dynamic = "force-dynamic";
// Basic abuse protection (per server instance; enough to stop casual spam).
const hits: Map<string, number[]> = ((globalThis as any).__hits ??= new Map());
const limited = (key: string, max: number, ms: number) => { const now = Date.now(), a = (hits.get(key) || []).filter((t) => now - t < ms); a.push(now); hits.set(key, a); return a.length > max; };
export const fetchCache = "force-no-store";
export const maxDuration = 60;
const safe = (uid?: string) => { const u = E.getUser(uid); return u ? { id: uid, name: u.name, bal: u.bal, pub: u.pub, bio: u.bio, verified: !!u.verified, wd: u.wd || [] } : null; };
export async function POST(req: Request, { params }: { params: { a: string } }) {
  await E.hydrate();
  const tok = cookies().get("sid")?.value; let uid = E.sessionUser(tok), newTok: string | undefined, clear = false;
  const b = await req.json().catch(() => ({})), need = () => { if (!uid) throw new Error("Sign in to continue"); return uid; };
  try {
    E.begin();
    const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim(), who = uid || ip;
    const rules: Record<string, [string, number, number]> = { signup: [ip, 5, 36e5], login: [ip, 20, 6e5], forgot: [ip, 5, 36e5], draft: [ip, 20, 6e4], resend: [who, 3, 6e5], verifycode: [who, 10, 6e5], trade: [who, 30, 6e4], sell: [who, 30, 6e4], create: [who, 10, 36e5] };
    const rule = rules[params.a];
    if (rule && limited(params.a + ":" + rule[0], rule[1], rule[2])) throw new Error("Too many requests. Please wait a moment and try again.");
    let out: any = {};
    switch (params.a) {
      case "me": break;
      case "signup": case "login": { const r = params.a === "signup" ? E.signup(b.email, b.name, b.pw, b.ref) : E.login(b.email, b.pw); uid = r.uid; newTok = r.token; if (params.a === "signup") await verifyMail(uid); break; }
      case "logout": E.logout(tok); uid = undefined; clear = true; break;
      case "draft": out = await draft(b.text); break;
      case "create": out = { id: (await E.createMarket(need(), b)).id }; break;
      case "trade": out = await E.trade(need(), b.id, b.side, +b.amt); break;
      case "propose": E.propose(need(), b.id, b.side); break;
      case "dispute": E.dispute(need(), b.id); break;
      case "faucet": E.faucet(need()); break;
      case "profile": E.setProfile(need(), b.name, b.bio); break;
      case "airdrop": { const u = E.getUser(need())!; try { await new Connection(process.env.RPC_URL || "https://api.devnet.solana.com").requestAirdrop(new PublicKey(u.pub), 1e9); } catch { throw new Error("Devnet faucet is busy, try again in a minute"); } break; }
      case "resend": await verifyMail(need()); break;
      case "forgot": { const r = E.startReset(b.email || ""); if (r) await mailReset(r.email, r.token).catch((e) => console.log("mail error:", e.message)); break; }
      case "reset": E.resetPassword(b.token, b.pw); break;
      case "withdraw": E.withdraw(need(), b.to, +b.amt); break;
      case "verifycode": E.verifyCode(need(), String(b.code || "")); break;
      case "results": out = { items: E.results(need()) }; break;
      case "ack": E.ack(need()); break;
      case "sell": out = await E.sell(need(), b.id, b.side, +b.frac); break;
      case "sweep": await E.chainSweep(); break;
      default: throw new Error("Bad action");
    }
    await E.flush();
    const r = NextResponse.json({ ok: true, user: safe(uid), ...out });
    if (newTok) r.cookies.set("sid", newTok, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 2592000, path: "/" });
    if (clear) r.cookies.delete("sid");
    return r;
  } catch (e: any) { await E.flush().catch(() => {}); return NextResponse.json({ ok: false, error: e.message }, { status: 400 }); } finally { E.end(); }
}

export async function GET() {
  await E.hydrate();
  const tok = cookies().get("sid")?.value, uid = E.sessionUser(tok);
  return NextResponse.json({ ...E.stats(), cookiePresent: !!tok, signedIn: !!uid, userFound: !!E.getUser(uid), hasDatabase: !!process.env.DATABASE_URL, mode: process.env.MODE || "demo", priceSource: process.env.PYTH_API_KEY ? "Pyth" : "Coinbase/Kraken", rollingError: E.dbg.rollingError, builder: LIVE ? await chain.builderInfo() : null, rows: await E.dbCounts().catch((e: any) => String(e.message)) });
}
