"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { post } from "@/lib/api";
export default function Fund() {
  const r = useRouter(), [u, setU] = useState<any>(null), [msg, setMsg] = useState(""), [qr, setQr] = useState(""), [to, setTo] = useState(""), [amt, setAmt] = useState("");
  const load = () => post("me").then((x) => (x.user ? setU(x.user) : r.push("/signup")));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (u) QRCode.toDataURL(u.pub, { margin: 1, width: 200 }).then(setQr); }, [u?.pub]);
  const act = async (a: string, ok: string, body: any = {}) => { setMsg("…"); const x = await post(a, body); setMsg(x.ok ? ok : x.error); load(); window.dispatchEvent(new Event("bal")); return x.ok; };
  if (!u) return null;
  return (<><h1>Wallet</h1><p className="mut">Foresight runs on Solana devnet, so all funds are free test money.</p>
    {!u.verified && <div className="card row" style={{ borderColor: "#5a4a1a" }}><span>📧 Verify your email to unlock withdrawals.</span><button className="ghost sp" onClick={() => act("resend", "Verification email sent")}>Resend link</button></div>}
    <div className="card"><div className="mut">Available balance</div><div className="big">${u.bal.toFixed(2)}</div></div>
    <div className="g3">
      <div className="card" style={{ margin: 0 }}><b>Daily test USDC</b><p className="mut">Claim $100 every 24 hours.</p><button onClick={() => act("faucet", "✓ $100 added")}>Claim $100</button></div>
      <div className="card" style={{ margin: 0 }}><b>Devnet SOL</b><p className="mut">1 SOL to cover network fees.</p><button className="ghost" onClick={() => act("airdrop", "✓ 1 SOL requested")}>Request airdrop</button></div>
      <div className="card" style={{ margin: 0, textAlign: "center" }}><b>Deposit address</b><div style={{ margin: "12px auto", background: "#fff", padding: 8, borderRadius: 12, width: 156 }}>{qr && <img src={qr} width={140} height={140} alt="Wallet QR" />}</div><p className="mut" style={{ wordBreak: "break-all", fontSize: 12 }}>{u.pub}</p><button className="ghost" onClick={() => { navigator.clipboard.writeText(u.pub); setMsg("Address copied"); }}>Copy</button></div>
    </div>
    <h2>Withdraw</h2><div className="card"><label>Solana address</label><input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Recipient wallet address" /><label>Amount (USD)</label><input type="number" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="Min $1" />
      <button onClick={async () => { if (await act("withdraw", "✓ Withdrawal queued", { to, amt: +amt })) { setTo(""); setAmt(""); } }}>Withdraw</button><p className="mut">Demo mode: withdrawals are queued and recorded. Real on-chain transfers switch on with live mode.</p></div>
    {u.wd.length > 0 && <>{u.wd.map((w: any, i: number) => <div key={i} className="card row" style={{ margin: "8px 0" }}><b>${w.amt.toFixed(2)}</b><span className="mut">{w.to.slice(0, 6)}…{w.to.slice(-4)}</span><span className="tag sp">{w.status}</span></div>)}</>}
    <p className="mut">{msg}</p></>);
}
