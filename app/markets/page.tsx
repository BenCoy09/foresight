import { hydrate } from "@/lib/engine";
import Link from "next/link";
import { listMarkets, price, vol, stats } from "@/lib/engine";
export const dynamic = "force-dynamic";
const TAGS = ["all", "crypto", "sports", "politics", "tech", "other"];
export default async function Home({ searchParams }: { searchParams: { tag?: string } }) { await hydrate();
  const tag = searchParams.tag || "all", ms = listMarkets().filter((m) => tag === "all" || m.tag === tag), s = stats();
  return (<>
    <h1>Markets</h1>
    <p className="mut">{s.users} traders · {s.markets} markets · {s.trades} trades · paste a link, trade the outcome in seconds.</p>
    <div className="row" style={{ margin: "12px 0" }}>{TAGS.map((t) => <Link key={t} href={t === "all" ? "/" : `/?tag=${t}`} className="tag" style={t === tag ? { background: "#8b5cf6", color: "#fff" } : {}}>{t}</Link>)}</div>
    {ms.length === 0 && <div className="card">No markets yet. <Link href="/create"><u>Create the first one</u></Link></div>}
    {ms.map((m) => { const p = price(m); return (
      <Link key={m.id} href={`/m/${m.id}`} className="card"><div className="row"><span className="tag">{m.tag}</span><span className="tag">{m.status === "final" ? `Resolved ${m.res}` : m.status === "proposed" ? "In dispute window" : "Open"}</span></div>
        <b style={{ display: "block", margin: "8px 0" }}>{m.q}</b><div className="bar"><i style={{ width: `${p * 100}%` }} /></div>
        <div className="row mut"><span>YES {(p * 100).toFixed(0)}%</span><span style={{ marginLeft: "auto" }}>${vol(m).toFixed(0)} vol · {m.bets.length} trades</span></div></Link>); })}
  </>);
}
