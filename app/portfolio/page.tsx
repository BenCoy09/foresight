import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUser, hydrate, positions, sessionUser } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export default async function Portfolio() {
  await hydrate();
  const uid = sessionUser(cookies().get("sid")?.value);
  if (!uid) redirect("/login?next=/portfolio");
  const u = getUser(uid)!, pos = positions(uid), open = pos.filter((x) => x.open).reduce((s, x) => s + x.value, 0), value = u.bal + open, pl = value - (u.funded ?? 100);
  const money = (n: number) => `${n >= 0 ? "+" : "−"}$${Math.abs(n).toFixed(2)}`;
  const St = ({ k, v, c }: any) => <div className="card" style={{ margin: 0 }}><div className="mut">{k}</div><div style={{ fontSize: 24, fontWeight: 800, color: c }}>{v}</div></div>;
  return (<><h1>Portfolio</h1>
    <div className="g4"><St k="Total value" v={`$${value.toFixed(2)}`} /><St k="Profit / loss" v={money(pl)} c={pl >= 0 ? "var(--yes)" : "var(--no)"} /><St k="Cash" v={`$${u.bal.toFixed(2)}`} /><St k="Open positions" v={pos.filter((x) => x.open).length} /></div>
    <h2>Positions</h2>
    {pos.length === 0 && <div className="card">No positions yet. <Link href="/markets"><u>Find a market</u></Link></div>}
    {pos.map((x, i) => { const d = x.value - x.cost; return (<Link key={i} href={`/m/${x.id}`} className="card"><div className="row"><span className="tag" style={{ color: x.side === "yes" ? "var(--yes)" : "var(--no)" }}>{x.side.toUpperCase()}</span><span className="tag">{x.open ? "Open" : x.res === x.side ? "Won" : "Lost"}</span></div><b style={{ display: "block", margin: "8px 0" }}>{x.q}</b><div className="row mut"><span>Cost ${x.cost.toFixed(2)}</span><span>Value ${x.value.toFixed(2)}</span><b className="sp" style={{ color: d >= 0 ? "var(--yes)" : "var(--no)" }}>{money(d)}</b></div></Link>); })}
  </>);
}
