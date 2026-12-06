import Link from "next/link";
import Countdown from "@/components/Countdown";
import { cookies } from "next/headers";
import { getUser, hydrate, listMarkets, price, sessionUser, stats, userStats, vol } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
const TAGS = ["all", "crypto", "sports", "politics", "tech", "other"], SORTS = [["trending", "Trending"], ["new", "New"], ["closing", "Closing soon"]];
export default async function Markets({ searchParams }: { searchParams: { tag?: string; sort?: string; q?: string } }) {
  await hydrate();
  const tag = searchParams.tag || "all", sort = searchParams.sort || "trending", q = (searchParams.q || "").trim().toLowerCase();
  const uid = sessionUser(cookies().get("sid")?.value), me = getUser(uid), mine = uid ? userStats(uid) : null, s = stats();
  let ms = listMarkets().filter((m) => (tag === "all" || m.tag === tag) && (!q || m.q.toLowerCase().includes(q)) && !(m.rolling && m.status === "final" && m.bets.length === 0));
  if (sort === "new") ms = [...ms].sort((a, b) => b.hist[0].t - a.hist[0].t);
  if (sort === "closing") ms = ms.filter((m) => m.status === "open").sort((a, b) => a.closes - b.closes);
  const href = (o: any) => `/markets?${new URLSearchParams({ tag, sort, ...(q ? { q } : {}), ...o })}`;
  const on = { background: "var(--acc)", color: "#04120b" };
  return (<>
    <div className="row"><h1 style={{ margin: 0 }}>{me ? `Hi, ${me.name}` : "Markets"}</h1><span className="mut sp">{s.users} traders · {s.trades} trades</span></div>
    {mine && mine.bets.length > 0 && <div className="card"><b>Your recent positions</b>{mine.bets.slice(0, 3).map((b, i) => <Link key={i} href={`/m/${b.m.id}`} className="row mut" style={{ margin: "10px 0 0" }}><span className="tag" style={{ color: b.side === "yes" ? "var(--yes)" : "var(--no)" }}>{b.side.toUpperCase()}</span><span style={{ flex: 1 }}>{b.m.q}</span><b style={{ color: "var(--tx)" }}>${Math.abs(b.amt).toFixed(0)}</b></Link>)}</div>}
    {mine && mine.trades === 0 && <div className="card" style={{ borderColor: "var(--acc)" }}><b>👋 Make your first trade</b><p className="mut">Pick any market below, choose YES or NO, and trade with your test funds. It takes 10 seconds.</p></div>}
    <form action="/markets" style={{ marginTop: 14 }}><input name="q" defaultValue={q} placeholder="Search markets" /><input type="hidden" name="tag" value={tag} /><input type="hidden" name="sort" value={sort} /></form>
    <div className="row" style={{ marginBottom: 8 }}>{TAGS.map((t) => <Link key={t} href={href({ tag: t })} className="tag" style={t === tag ? on : {}}>{t}</Link>)}</div>
    <div className="row" style={{ marginBottom: 12 }}>{SORTS.map(([k, l]) => <Link key={k} href={href({ sort: k })} className="tag" style={k === sort ? on : {}}>{l}</Link>)}</div>
    {ms.length === 0 && <div className="card">No markets match. <Link href="/create"><u>Create one</u></Link></div>}
    {ms.map((m) => { const p = price(m); return (
      <Link key={m.id} href={`/m/${m.id}`} className="card"><div className="row"><span className="tag">{m.tag}</span><span className="tag">{m.status === "final" ? `Resolved ${m.res}` : m.status === "proposed" ? "In dispute window" : "Open"}</span>{m.rolling && <span className="tag">⚡ Hourly</span>}{m.oracle && <span className="tag">🔮 Pyth</span>}{m.chainId && <span className="tag">⛓ on-chain</span>}{m.status === "open" && <Countdown to={m.closes} />}</div>
        <b style={{ display: "block", margin: "10px 0 4px", lineHeight: 1.3 }}>{m.q}</b><div className="bar"><i style={{ width: `${p * 100}%` }} /></div>
        <div className="row"><span style={{ color: "var(--yes)", fontWeight: 700 }}>YES {(p * 100).toFixed(0)}¢</span><span style={{ color: "var(--no)", fontWeight: 700 }}>NO {((1 - p) * 100).toFixed(0)}¢</span><span className="sp mut">${vol(m).toFixed(0)} vol · {m.bets.length} trades</span></div></Link>); })}
  </>);
}
