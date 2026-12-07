"use client";
import { useEffect, useState } from "react";
export default function LivePrice({ pair, threshold, dir }: { pair: string; threshold: number; dir: "above" | "below" }) {
  const [px, setPx] = useState(0);
  useEffect(() => {
    let on = true;
    const load = () => fetch(`https://api.coinbase.com/v2/prices/${pair.replace("/", "-")}/spot`).then((r) => r.json()).then((j) => on && setPx(Number(j.data.amount))).catch(() => {});
    load(); const t = setInterval(load, 10000);
    return () => { on = false; clearInterval(t); };
  }, [pair]);
  if (!px) return null;
  const gap = ((threshold - px) / px) * 100, need = dir === "above" ? gap : -gap;
  return (<div className="card row" style={{ margin: "8px 0" }}><span className="live" /><span>{pair} now <b>${px.toLocaleString("en-US", { maximumFractionDigits: 2 })}</b></span>
    <span className="mut sp">{need <= 0 ? "already on the YES side" : `needs ${need.toFixed(2)}% ${dir === "above" ? "up" : "down"} for YES`}</span></div>);
}
