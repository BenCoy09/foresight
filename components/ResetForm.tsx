"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { post } from "@/lib/api";
export default function ResetForm({ token }: { token: string }) {
  const r = useRouter(), [pw, setPw] = useState(""), [err, setErr] = useState("");
  const go = async () => { const x = await post("reset", { token, pw }); x.ok ? r.push("/login") : setErr(x.error); };
  return (<div className="auth"><h1>Choose a new password</h1><label>New password</label><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="8+ characters" />{err && <p style={{ color: "var(--no)", margin: "0 0 12px" }}>{err}</p>}<button style={{ width: "100%" }} onClick={go}>Update password</button></div>);
}
