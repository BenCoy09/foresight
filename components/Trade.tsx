"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
export default function Trade({ m, isCreator, canDispute }: { m: any; isCreator: boolean; canDispute: boolean }) {
  const r = useRouter(); const [amt, setAmt] = useState(10); const [msg, setMsg] = useState<any>(""); const [called, setCalled] = useState(""); const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => { setNow(Date.now()); if (m.chainPending) fetch("/api/sweep", { method: "POST", body: "{}" }); r.refresh(); }, 4000); return () => clearInterval(t); }, [m.chainPending]);
  const call = async (a: string, body: any) => {
    setMsg(a === "trade" ? "Confirming on-chain… this can take a few seconds" : "Working…");
    const x = await fetch("/api/" + a, { method: "POST", body: JSON.stringify({ id: m.id, ...body }) }).then((r) => r.json());
    const link = x.sig ? `https://solscan.io/tx/${x.sig}?cluster=devnet` : x.wallet ? `https://solscan.io/account/${x.wallet}?cluster=devnet` : ""; setMsg(x.ok ? (a === "trade" ? <span>✓ Bought {x.shares?.toFixed(1)} shares{link && <> · <a href={link} target="_blank" style={{ color: "var(--acc)" }}>view on Solscan ↗</a></>}{!link && <span className="mut"> · demo trade (off-chain)</span>}</span> : a === "sell" ? <span>✓ Sold for ${x.proceeds?.toFixed(2)}{link && <> · <a href={link} target="_blank" style={{ color: "var(--acc)" }}>view on Solscan ↗</a></>}</span> : "✓ Done") : x.error); if (!x.ok && /Sign in/.test(x.error)) r.push("/signup"); if (a === "trade" && x.ok) setCalled(`I'm ${String(body.side).toUpperCase()} on: ${m.q}`);
    [0, 800, 2000].forEach((ms) => setTimeout(() => r.refresh(), ms)); window.dispatchEvent(new Event("bal"));
  };
  const k = m.y * m.n, q = (s: string) => (s === "yes" ? m.y + amt - k / (m.n + amt) : m.n + amt - k / (m.y + amt));
  const url = typeof window !== "undefined" ? window.location.href : "";
  const share = (<div className="row" style={{ marginTop: 12 }}>
    <a className="btn ghost" target="_blank" href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(called || m.q)}`}>Telegram</a>
    <a className="btn ghost" target="_blank" href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(called || m.q)}`}>X</a>
    <button className="ghost" onClick={() => { navigator.clipboard.writeText(url); setMsg("Link copied"); }}>Copy link</button></div>);
  if (m.status === "final") return <div className="card"><div className="big">Resolved: {m.res.toUpperCase()}</div>{share}</div>;
  if (m.status === "proposed") {
    const left = Math.max(0, Math.round((m.until - now) / 1000));
    return (<div className="card"><div className="big">Proposed: {m.prop.toUpperCase()}</div><p className="mut">Dispute window closes in {left}s. Traders can dispute if the outcome is wrong.</p>
      {canDispute && <button className="no" onClick={() => call("dispute", {})}>Dispute</button>} <span className="mut">{msg}</span>{share}</div>);
  }
  return (<div className="card">
    <div className="row">{[5, 10, 25].map((a) => <button key={a} className={a === amt ? "" : "ghost"} onClick={() => setAmt(a)}>${a}</button>)}</div>
    <div className="grid" style={{ marginTop: 10 }}>
      <button className="yes" onClick={() => call("trade", { side: "yes", amt })}>Buy YES<br /><small>pays {(q("yes") / amt).toFixed(2)}x · avg {(100 * amt / q("yes")).toFixed(0)}¢</small></button>
      <button className="no" onClick={() => call("trade", { side: "no", amt })}>Buy NO<br /><small>pays {(q("no") / amt).toFixed(2)}x · avg {(100 * amt / q("no")).toFixed(0)}¢</small></button></div>
    {(["yes", "no"] as const).filter((s) => (m.mine?.[s] || 0) > 0.01).map((s) => (
      <div key={s} className="row" style={{ marginTop: 10 }}><span className="mut">You hold {m.mine[s].toFixed(1)} {s.toUpperCase()}</span>
        <button className="ghost sp" onClick={() => call("sell", { side: s, frac: 0.5 })}>Sell half</button><button className="ghost" onClick={() => call("sell", { side: s, frac: 1 })}>Sell all</button></div>))}
    <p className="mut">{msg}</p>{share}
    {isCreator && <div style={{ marginTop: 12 }}><p className="mut">You created this. Propose the outcome:</p><div className="grid"><button className="ghost" onClick={() => call("propose", { side: "yes" })}>Resolve YES</button><button className="ghost" onClick={() => call("propose", { side: "no" })}>Resolve NO</button></div></div>}
  </div>);
}
