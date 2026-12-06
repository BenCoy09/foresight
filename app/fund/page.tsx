"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { post } from "@/lib/api";
export default function Fund() {
  const r = useRouter(), [u, setU] = useState<any>(null), [msg, setMsg] = useState(""), [qr, setQr] = useState(""), [to, setTo] = useState(""), [amt, setAmt] = useState(""), [code, setCode] = useState("");
  const load = () => post("me").then((x) => (x.user ? setU(x.user) : r.push("/signup")));
  useEffect(() => { load(); }, []);
  useEffect(() => { if (u) QRCode.toDataURL(u.pub, { margin: 1, width: 200 }).then(setQr); }, [u?.pub]);
  const act = async (a: string, ok: string, body: any = {}) => { setMsg("…"); const x = await post(a, body); setMsg(x.ok ? ok : x.error); load(); window.dispatchEvent(new Event("bal")); return x.ok; };
  if (!u) return null;
  return (<><h1>Wallet</h1>
    <div className="card"><div className="mut">Available balance</div><div className="big">${u.bal.toFixed(2)}</div>
      <p className="mut">Test funds only. You can top up once a day.</p><div className="row"><button onClick={() => act("faucet", "✓ $100 added")}>Add $100 test funds</button><span className="mut">{msg}</span></div></div>
    <div className="card"><b>Invite friends: you both get $50</b><p className="mut">Each friend who signs up with your link adds $50 test funds to both of you.</p>
      <div className="row"><button className="ghost" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/signup?ref=${u.id}`); setMsg("Invite link copied"); }}>Copy invite link</button>
        <a className="btn ghost" target="_blank" href={`https://t.me/share/url?url=${encodeURIComponent(`${window.location.origin}/signup?ref=${u.id}`)}&text=${encodeURIComponent("Trade prediction markets on Solana with free test funds")}`}>Share on Telegram</a></div></div>
    <details className="card"><summary style={{ cursor: "pointer", fontWeight: 600 }}>Advanced: wallet address and withdrawals</summary>
      <div style={{ textAlign: "center", margin: "16px 0" }}><div style={{ background: "#fff", padding: 8, borderRadius: 12, width: 156, margin: "0 auto 10px" }}>{qr && <img src={qr} width={140} height={140} alt="Wallet QR" />}</div>
        <p className="mut" style={{ wordBreak: "break-all", fontSize: 12 }}>{u.pub}</p>
        <div className="row" style={{ justifyContent: "center" }}><button className="ghost" onClick={() => { navigator.clipboard.writeText(u.pub); setMsg("Address copied"); }}>Copy address</button><button className="ghost" onClick={() => act("airdrop", "✓ 1 SOL requested")}>Get devnet SOL</button></div></div>
      <label>Withdraw to a Solana address</label><input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Recipient address" /><input type="number" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="Amount in USD (min $1)" />
      <button onClick={async () => { if (await act("withdraw", "✓ Withdrawal queued", { to, amt: +amt })) { setTo(""); setAmt(""); } }}>Withdraw</button>
      {!u.verified && <div style={{ marginTop: 12 }}><p className="mut">Withdrawals need a verified email. <a href="#" onClick={(e) => { e.preventDefault(); act("resend", "Code sent (check spam the first time)"); }} style={{ color: "var(--acc)" }}>Email me a code</a></p><div className="row"><input style={{ flex: 1, margin: 0 }} value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code" inputMode="numeric" /><button className="ghost" onClick={() => act("verifycode", "✓ Email verified", { code })}>Verify</button></div></div>}
      {u.wd.map((w: any, i: number) => <div key={i} className="row mut" style={{ marginTop: 8 }}><b>${w.amt.toFixed(2)}</b>{w.to.slice(0, 6)}…{w.to.slice(-4)}<span className="tag sp">{w.status}</span></div>)}
    </details></>);
}
