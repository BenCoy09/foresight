import Link from "next/link";
import { hydrate, onchain } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const metadata = { title: "On-chain proof · Foresight" };
const scan = (p: string) => `https://solscan.io/${p}?cluster=devnet`;
export default async function Proof() {
  await hydrate();
  const oc = onchain();
  return (<><h1>On-chain proof</h1><p className="mut">Real trades on the PREDICT pm-AMM program on Solana devnet. Every link opens Solscan.</p>
    <div className="g4"><div className="card" style={{ margin: 0 }}><div className="mut">Trades</div><div style={{ fontSize: 26, fontWeight: 800 }}>{oc.trades}</div></div><div className="card" style={{ margin: 0 }}><div className="mut">Wallets</div><div style={{ fontSize: 26, fontWeight: 800 }}>{oc.wallets}</div></div><div className="card" style={{ margin: 0 }}><div className="mut">Volume</div><div style={{ fontSize: 26, fontWeight: 800 }}>${oc.volume.toFixed(0)}</div></div></div>
    <h2>Markets</h2>{oc.markets.length === 0 && <div className="card">No on-chain markets yet.</div>}
    {oc.markets.map((m: any) => <a key={m.id} className="card" href={scan("account/" + m.pda)} target="_blank">{m.q}<div className="mut">Market account ↗</div></a>)}
    <h2>Latest trades</h2>{oc.items.length === 0 && <div className="card">No on-chain trades yet.</div>}
    {oc.items.map((b: any, i: number) => <a key={i} className="card row" href={b.sig ? scan("tx/" + b.sig) : scan("account/" + b.wallet)} target="_blank"><span className="tag" style={{ color: b.side === "yes" ? "var(--yes)" : "var(--no)" }}>{b.amt < 0 ? "SELL" : "BUY"} {b.side.toUpperCase()}</span><span style={{ flex: 1 }}>{b.q}</span><span className="mut">${Math.abs(b.amt).toFixed(2)} ↗</span></a>)}
    <p className="mut"><Link href="/stats"><u>Back to traction</u></Link></p></>);
}
