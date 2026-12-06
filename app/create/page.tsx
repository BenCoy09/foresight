"use client";
import { useState } from "react";
import { parseOracle } from "@/lib/oracle";
import { useRouter } from "next/navigation";
export default function Create() {
  const r = useRouter(); const [text, setText] = useState(""); const [d, setD] = useState<any>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [auto, setAuto] = useState(true);
  const post = (a: string, b: any) => fetch("/api/" + a, { method: "POST", body: JSON.stringify(b) }).then((r) => r.json());
  const go = async () => { setBusy(true); setErr(""); const x = await post("draft", { text }); setBusy(false); x.ok ? setD(x.draft) : setErr(x.error); };
  const make = async () => { setBusy(true); const x = await post("create", { ...d, auto: !!o && auto }); setBusy(false); if (x.ok) r.push("/m/" + x.id); else { setErr(x.error); if (/Sign in/.test(x.error)) r.push("/signup"); } };
  const set = (k: string, v: any) => setD({ ...d, [k]: v });
  const o = d ? parseOracle(d.q) : null;
  return (<>
    <h1>New market</h1><p className="mut">Paste a headline, tweet, or article link.</p>
    <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Bitcoin to hit $150k before 2027" />
    <button onClick={go} disabled={busy || !text}>{busy ? "Drafting…" : "Draft market ✨"}</button>
    {err && <p style={{ color: "var(--no)" }}>{err}</p>}
    {d && <div className="card"><p className="mut">{d.ai ? "AI-drafted" : "Auto-drafted"}. Edit anything:</p>
      <label className="mut">Question</label><input value={d.q} onChange={(e) => set("q", e.target.value)} />
      <label className="mut">Resolution source</label><input value={d.src} onChange={(e) => set("src", e.target.value)} />
      <div className="grid"><div><label className="mut">Category</label><select value={d.tag} onChange={(e) => set("tag", e.target.value)}>{["crypto", "sports", "politics", "tech", "other"].map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label className="mut">Closes in (days; 0.01 is about 15 min)</label><input type="number" value={d.days} onChange={(e) => set("days", e.target.value)} /></div></div>
      {o && <label style={{ display: "flex", gap: 8, alignItems: "center", margin: "4px 0 14px", color: "var(--tx)", fontSize: 14 }}><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} style={{ width: "auto", margin: 0 }} />Auto-resolve from the live price: {o.pair} {o.dir === "above" ? "at or above" : "below"} ${o.threshold.toLocaleString("en-US")} at close = YES</label>}
      <button onClick={make} disabled={busy}>Launch market 🚀</button></div>}
  </>);
}
