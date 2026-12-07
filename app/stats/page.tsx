import Link from "next/link";
import { hydrate, listMarkets, onchain, stats, trend, vol } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const metadata = { title: "Traction · Foresight" };
export default async function Stats() {
  await hydrate();
  const s = stats(), rows = trend(7), oc = onchain(), volume = listMarkets().reduce((t, m) => t + vol(m), 0), max = Math.max(1, ...rows.map((r) => r.trades));
  const St = ({ k, v }: any) => <div className="card" style={{ margin: 0 }}><div className="mut">{k}</div><div style={{ fontSize: 26, fontWeight: 800 }}>{v}</div></div>;
  return (<><h1>Live traction</h1><p className="mut">Real usage of Foresight, updated live.</p>
    <div className="g4"><St k="Traders" v={s.users} /><St k="Markets" v={s.markets} /><St k="Trades" v={s.trades} /><St k="Volume" v={`$${volume.toFixed(0)}`} /></div>
    <div className="g4" style={{ marginTop: 12 }}><St k="On-chain trades" v={oc.trades} /><St k="On-chain wallets" v={oc.wallets} /><St k="On-chain volume" v={`$${oc.volume.toFixed(0)}`} /><St k="Fees generated" v={`$${oc.fees.toFixed(2)}`} /></div>
    <h2>Last 7 days</h2>
    {rows.map((r) => <div key={r.d} className="card row" style={{ margin: "6px 0" }}><b style={{ width: 58 }}>{r.d}</b><div style={{ flex: 1, minWidth: 70 }}><div className="bar" style={{ margin: 0 }}><i style={{ width: `${(100 * r.trades) / max}%` }} /></div></div><span className="mut">{r.users} new · {r.trades} trades · ${r.volume.toFixed(0)}</span></div>)}
    <p className="mut"><Link href="/proof"><u>See the on-chain transactions</u></Link></p></>);
}
