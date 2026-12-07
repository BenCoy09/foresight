import { cookies } from "next/headers";
import { chain, LIVE } from "@/lib/onchain";
import { dbCounts, dbg, getUser, hydrate, sessionUser, stats } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export default async function Status() {
  await hydrate();
  const tok = cookies().get("sid")?.value, uid = sessionUser(tok), rows = await dbCounts().catch((e: any) => String(e.message));
  const info = { ...stats(), hasDatabase: !!process.env.DATABASE_URL, mode: process.env.MODE || "demo", priceSource: process.env.PYTH_API_KEY ? "Pyth" : "Coinbase/Kraken", rollingError: dbg.rollingError, builder: LIVE ? await chain.builderInfo() : null, cookiePresent: !!tok, signedIn: !!uid, userFound: !!getUser(uid), rows };
  return (<><h1>Status</h1><pre className="card" style={{ whiteSpace: "pre-wrap" }}>{JSON.stringify(info, null, 2)}</pre></>);
}
