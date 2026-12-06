"use client";
import { useEffect, useState } from "react";
export default function Countdown({ to }: { to: number }) {
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(t); }, []);
  if (!now) return null;
  const s = Math.floor((to - now) / 1000);
  if (s <= 0) return <span className="tag" style={{ textTransform: "none" }}>Closed</span>;
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return <span className="tag" style={{ textTransform: "none" }}>⏱ closes in {d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${s % 60}s`}</span>;
}
