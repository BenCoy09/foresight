"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "./Logo";
import Avatar from "./Avatar";
import { post } from "@/lib/api";
export default function Nav() {
  const [u, setU] = useState<any>(null), [ready, setReady] = useState(false);
  const load = () => post("me").then((x) => { setU(x.user); setReady(true); });
  useEffect(() => { try { const r = new URLSearchParams(window.location.search).get("ref"); if (r) localStorage.setItem("ref", r); } catch { /* storage unavailable */ } load(); window.addEventListener("bal", load); return () => window.removeEventListener("bal", load); }, []);
  return (<nav><div className="wrap">
    <Link href="/" className="brand"><Logo />Foresight</Link>
    <div className="links"><Link href="/markets">Markets</Link><Link href="/create">Create</Link><Link href="/portfolio">Portfolio</Link><Link href="/top">Leaderboard</Link></div>
    <div className="row sp">{ready && (u ? (<><Link href="/fund" className="pill">${u.bal.toFixed(2)} <span style={{ color: "var(--acc)" }}>+</span></Link><Link href="/u/me"><Avatar name={u.name} size={34} /></Link></>)
      : (<><Link href="/login" className="mut" style={{ fontWeight: 600 }}>Sign in</Link><Link href="/signup" className="btn" style={{ padding: "9px 16px" }}>Get started</Link></>))}</div>
  </div></nav>);
}
