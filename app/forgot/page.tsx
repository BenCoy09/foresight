"use client";
import { useState } from "react";
import { post } from "@/lib/api";
export default function Forgot() {
  const [e, setE] = useState(""), [done, setDone] = useState(false), [b, setB] = useState(false);
  const go = async () => { setB(true); await post("forgot", { email: e }); setB(false); setDone(true); };
  return (<div className="auth"><h1>Reset your password</h1>{done ? <p className="mut">If that email has an account, a reset link is on its way. It expires in 1 hour.</p> : <><p className="mut" style={{ marginBottom: 24 }}>Enter your email and we'll send you a link.</p><label>Email</label><input type="email" value={e} onChange={(x) => setE(x.target.value)} placeholder="you@email.com" /><button style={{ width: "100%" }} onClick={go} disabled={b || !e}>{b ? "Sending…" : "Send reset link"}</button></>}</div>);
}
