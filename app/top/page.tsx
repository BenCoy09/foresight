import Link from "next/link";
import { cookies } from "next/headers";
import Avatar from "@/components/Avatar";
import { hydrate, leaderboard, sessionUser } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export default async function Top() {
  await hydrate();
  const me = sessionUser(cookies().get("sid")?.value), rows = leaderboard(), medal = ["🥇", "🥈", "🥉"];
  return (<><h1>Leaderboard</h1><p className="mut">Ranked by profit: your portfolio value (balance plus open positions) minus the test funds you received. You appear after your first trade.</p>
    {rows.length === 0 && <div className="card">No traders yet. Make the first trade.</div>}
    {rows.map((u, i) => <Link key={u.id} href={`/u/${u.id}`} className="card row" style={u.id === me ? { borderColor: "var(--acc)" } : {}}><b style={{ width: 28 }}>{medal[i] || i + 1}</b><Avatar name={u.name} /><div><div>{u.name}</div><div className="mut" style={{ fontSize: 12 }}>{u.trades} trades</div></div><b className="sp" style={{ color: u.profit >= 0 ? "var(--yes)" : "var(--no)" }}>{u.profit >= 0 ? "+" : "−"}${Math.abs(u.profit).toFixed(2)}</b></Link>)}
  </>);
}
