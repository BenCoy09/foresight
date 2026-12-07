import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hydrate, sessionUser } from "@/lib/engine";
import Link from "next/link";
import { listMarkets, price, vol, stats } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export default async function Landing() { await hydrate();
  if (sessionUser(cookies().get("sid")?.value)) redirect("/markets"); // signed-in users go straight to the app
  const ms = listMarkets(), top = ms.slice(0, 4), s = stats();
  const recent = ms.flatMap((m) => m.bets.map((b) => ({ ...b, q: m.q, id: m.id }))).sort((a, b) => b.t - a.t).slice(0, 5);
  const tick = ms.map((m) => `${m.q}  ·  YES ${(price(m) * 100).toFixed(0)}%`);
  const steps = [["01", "Paste a headline", "Drop in any news, tweet or link. We draft the market, the resolution rule and the deadline."], ["02", "Trade the odds", "Start with $100 in test funds. Prices move with every trade, and you see your payout before you commit."], ["03", "Fair resolution", "Outcomes are proposed in public and open to dispute before anyone is paid."]];
  return (<>
    <section className="hero"><div className="glow" /><span className="pill"><span className="live" />Live on Solana devnet</span>
      <h1>Trade on what <em>happens next.</em></h1><p>Turn any headline into a market in seconds. No wallet setup, no friction, just your read on the future.</p>
      <div className="row" style={{ justifyContent: "center" }}><Link className="btn" href="/signup">Get started free</Link><Link className="btn ghost" href="/markets">Explore markets</Link></div></section>
    <div className="marq"><div>{[...tick, ...tick].map((t, i) => <span key={i}>{t}</span>)}</div></div>
    <h2 style={{ marginTop: 0 }}>Trending now</h2>
    <div className="g3">{top.map((m) => { const p = price(m); return (<Link key={m.id} href={`/m/${m.id}`} className="card" style={{ margin: 0 }}><span className="tag">{m.tag}</span><b style={{ display: "block", margin: "12px 0 4px", lineHeight: 1.3 }}>{m.q}</b><div className="bar"><i style={{ width: `${p * 100}%` }} /></div><div className="row mut"><span>YES {(p * 100).toFixed(0)}%</span><span className="sp">${vol(m).toFixed(0)} vol</span></div></Link>); })}</div>
    {recent.length > 0 && <><h2>Latest trades</h2>{recent.map((b, i) => <Link key={i} href={`/m/${b.id}`} className="card row" style={{ margin: "8px 0" }}><span className="tag" style={{ color: b.side === "yes" ? "var(--yes)" : "var(--no)" }}>{b.side.toUpperCase()}</span><span>{b.who} · ${Math.abs(b.amt).toFixed(0)} · {b.q}</span></Link>)}</>}
    <h2>How it works</h2><div className="g3">{steps.map(([n, t, d]) => <div key={n} className="card" style={{ margin: 0 }}><div className="num">{n}</div><b style={{ fontSize: 18 }}>{t}</b><p className="mut">{d}</p></div>)}</div>
    <h2>Built on trust</h2><div className="g3"><div className="card" style={{ margin: 0 }}><b>Open dispute window</b><p className="mut">Every outcome is proposed publicly. Traders can challenge a wrong call before payouts happen.</p></div><div className="card" style={{ margin: 0 }}><b>Clear resolution sources</b><p className="mut">Each market states exactly how it resolves, up front, before you trade.</p></div><div className="card" style={{ margin: 0 }}><b>Sub-cent fees on Solana</b><p className="mut">Small bets make sense when trades cost a fraction of a cent.</p></div></div>
    <h2>Why Solana and the pm-AMM</h2><div className="g3">
      <div className="card" style={{ margin: 0 }}><b>Sub-cent fees</b><p className="mut">A $1 bet only makes sense when a trade costs a fraction of a cent.</p></div>
      <div className="card" style={{ margin: 0 }}><b>Hourly markets</b><p className="mut">Fast finality lets markets open, close and pay out within the hour.</p></div>
      <div className="card" style={{ margin: 0 }}><b>Built on the pm-AMM</b><p className="mut">Liquidity designed for price markets, so the first trade always works. <Link href="/about"><u>Why</u></Link></p></div></div>
    <div className="card" style={{ textAlign: "center", padding: 48, marginTop: 48 }}><div className="big">{s.trades} trades and counting</div><p className="mut">{s.users} traders · {s.markets} markets</p><Link className="btn" href="/signup">Start trading</Link></div>
  </>);
}
