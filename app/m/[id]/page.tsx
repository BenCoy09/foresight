import { hydrate } from "@/lib/engine";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Chart from "@/components/Chart";
import LivePrice from "@/components/LivePrice";
import Countdown from "@/components/Countdown";
import Trade from "@/components/Trade";
import Link from "next/link";
import { getMarket, getUser, price, sessionUser, vol } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export async function generateMetadata({ params }: { params: { id: string } }) { await hydrate();
  const m = getMarket(params.id); return { title: m ? m.q : "Market", description: m ? `YES ${(price(m) * 100).toFixed(0)}% · live prediction market` : "" };
}
export default async function Page({ params }: { params: { id: string } }) { await hydrate();
  const m = getMarket(params.id); if (!m) return notFound();
  const uid = sessionUser(cookies().get("sid")?.value) || "", p = price(m);
  const held = (s: string) => m.bets.filter((b) => b.u === uid && b.side === s).reduce((t, b) => t + b.shares, 0);
  return (<>
    <div className="row"><span className="tag">{m.tag}</span>{m.oracle && <span className="tag">🔮 Auto-resolve</span>}{m.status === "open" && <Countdown to={m.closes} />}{getUser(m.creator) && <Link href={`/u/${m.creator}`} className="mut">by {getUser(m.creator)!.name}</Link>}{m.chainId && <span className="tag">⛓ on-chain · devnet</span>}<span className="mut">Closes {new Date(m.closes).toLocaleDateString()}</span>{m.disputes > 0 && <span className="tag">{m.disputes} dispute(s)</span>}</div>
    <h1>{m.q}</h1>
    <div className="big" style={{ color: "var(--yes)" }}>{(p * 100).toFixed(0)}% YES</div>
    {m.oracle && m.status === "open" && <LivePrice pair={m.oracle.pair} threshold={m.oracle.threshold} dir={m.oracle.dir} />}
    <div className="card"><Chart hist={m.hist} /><div className="mut">${vol(m).toFixed(0)} volume · {m.bets.length} trades</div></div>
    <Trade m={{ id: m.id, q: m.q, y: m.y, n: m.n, status: m.status, prop: m.prop, until: m.until, res: m.res, chainPending: m.chainPending, mine: { yes: held("yes"), no: held("no") } }} isCreator={m.creator === uid && !m.oracle} canDispute={m.bets.some((b) => b.u === uid)} />
    <div className="card"><b>How this resolves</b><p className="mut">{m.oracle ? `Settled automatically from the ${m.oracle.source ?? "Pyth"} ${m.oracle.pair} price at close: YES if ${m.oracle.dir === "above" ? "at or above" : "below"} $${m.oracle.threshold.toLocaleString("en-US")}. No one can change the outcome.${m.oraclePrice ? ` Closing price: $${m.oraclePrice.toLocaleString("en-US", { maximumFractionDigits: 2 })}.` : ""}` : `${m.src}. Outcomes are proposed publicly, then open to a dispute window before payouts.`}</p>{m.resolveSig && <p><a href={`https://solscan.io/tx/${m.resolveSig}?cluster=devnet`} target="_blank" style={{ color: "var(--acc)" }}>Settlement transaction on Solscan ↗</a></p>}</div>
    <div className="card"><b>Activity</b>{m.bets.slice(-8).reverse().map((b, i) => <div key={i} className="mut">{b.who} {b.amt < 0 ? "sold" : "bought"} ${Math.abs(b.amt).toFixed(2)} {b.side.toUpperCase()}{b.sig && <> · <a href={`https://solscan.io/tx/${b.sig}?cluster=devnet`} target="_blank" style={{ color: "var(--acc)" }}>tx ↗</a></>}</div>)}{m.bets.length === 0 && <div className="mut">No trades yet. Be first.</div>}</div>
  </>);
}
