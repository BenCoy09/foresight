"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { post } from "@/lib/api";
export default function Auth({ mode }: { mode: "login" | "signup" }) {
  const r = useRouter(), [f, setF] = useState({ email: "", name: "", pw: "" }), [err, setErr] = useState(""), [b, setB] = useState(false), s = mode === "signup";
  const go = async () => { setB(true); setErr(""); let ref: string | undefined; try { ref = localStorage.getItem("ref") || undefined; } catch { /* storage unavailable */ }
    const x = await post(mode, { ...f, ref }); setB(false); if (x.ok) { window.dispatchEvent(new Event("bal")); { const nx = new URLSearchParams(window.location.search).get("next"); r.push(nx && nx.startsWith("/") && !nx.startsWith("//") ? nx : "/markets"); } r.refresh(); } else setErr(x.error); };
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (<div className="auth" onKeyDown={(e) => e.key === "Enter" && go()}>
    <h1>{s ? "Create your account" : "Welcome back"}</h1>
    <p className="mut" style={{ marginBottom: 24 }}>{s ? "You get $100 in test funds the moment you join." : "Sign in to keep trading."}</p>
    <label>Email</label><input type="email" value={f.email} onChange={set("email")} placeholder="you@email.com" />
    {s && <><label>Display name</label><input value={f.name} onChange={set("name")} placeholder="satoshi" /></>}
    <label>Password</label><input type="password" value={f.pw} onChange={set("pw")} placeholder="8+ characters" />
    {!s && <p style={{ margin: "-6px 0 14px", textAlign: "right" }}><Link href="/forgot" className="mut">Forgot password?</Link></p>}
    {err && <p style={{ color: "var(--no)", margin: "0 0 12px" }}>{err}</p>}
    <button style={{ width: "100%" }} onClick={go} disabled={b}>{b ? "One moment…" : s ? "Create account" : "Sign in"}</button>
    <p className="mut" style={{ textAlign: "center", marginTop: 18 }}>{s ? "Have an account? " : "New here? "}<Link href={s ? "/login" : "/signup"} style={{ color: "var(--acc)" }}>{s ? "Sign in" : "Sign up"}</Link></p>
  </div>);
}
