import { hydrate } from "@/lib/engine";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Chart from "@/components/Chart";
import Trade from "@/components/Trade";
import { getMarket, price, sessionUser, vol } from "@/lib/engine";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: { id: string } }) { await hydrate();
  const m = getMarket(params.id); return { title: m ? m.q : "Market", description: m ? `YES ${(price(m) * 100).toFixed(0)}% · live prediction market` : "" };
}
export default async function Page({ params }: { params: { id: string } }) { await hydrate();
  const m = getMarket(params.id); if (!m) return notFound();
  const uid = sessionUser(cookies().get("sid")?.value) || "", p = price(m);
  return (<>
    <div className="row"><span className="tag">{m.tag}</span>{m.chainId && <span className="tag">⛓ on-chain · devnet</span>}<span className="mut">Closes {new Date(m.closes).toLocaleDateString()}</span>{m.disputes > 0 && <span className="tag">{m.disputes} dispute(s)</span>}</div>
    <h1>{m.q}</h1>
    <div className="big" style={{ color: "var(--yes)" }}>{(p * 100).toFixed(0)}% YES</div>
    <div className="card"><Chart hist={m.hist} /><div className="mut">${vol(m).toFixed(0)} volume · {m.bets.length} trades</div></div>
    <Trade m={{ id: m.id, q: m.q, y: m.y, n: m.n, status: m.status, prop: m.prop, until: m.until, res: m.res, chainPending: m.chainPending }} isCreator={m.creator === uid} canDispute={m.bets.some((b) => b.u === uid)} />
    <div className="card"><b>How this resolves</b><p className="mut">{m.src}. Outcomes are proposed publicly, then open to a dispute window before payouts.</p></div>
    <div className="card"><b>Activity</b>{m.bets.slice(-8).reverse().map((b, i) => <div key={i} className="mut">{b.who} bought ${b.amt} {b.side.toUpperCase()}{b.sig && <> · <a href={`https://solscan.io/tx/${b.sig}?cluster=devnet`} target="_blank" style={{ color: "var(--acc)" }}>tx ↗</a></>}</div>)}{m.bets.length === 0 && <div className="mut">No trades yet. Be first.</div>}</div>
  </>);
}
