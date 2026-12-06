"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { post } from "@/lib/api";
export default function ResultsBanner() {
  const [items, setItems] = useState<any[]>([]);
  const load = () => post("results").then((x) => x.ok && setItems(x.items || []));
  useEffect(() => { load(); const t = setInterval(load, 60000); window.addEventListener("bal", load); return () => { clearInterval(t); window.removeEventListener("bal", load); }; }, []);
  if (!items.length) return null;
  const dismiss = async () => { await post("ack"); setItems([]); };
  return (<div className="card" style={{ borderColor: "var(--acc)" }}>
    {items.slice(0, 3).map((i) => <Link key={i.id} href={`/m/${i.id}`} className="row" style={{ margin: "4px 0" }}><b style={{ color: i.net >= 0 ? "var(--yes)" : "var(--no)" }}>{i.net >= 0 ? "🎉 You won" : "Resolved: you lost"} ${Math.abs(i.net).toFixed(2)}</b><span className="mut">{i.q}</span></Link>)}
    <button className="ghost" style={{ marginTop: 8 }} onClick={dismiss}>Dismiss</button></div>);
}
