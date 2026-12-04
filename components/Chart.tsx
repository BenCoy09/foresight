export default function Chart({ hist }: { hist: { t: number; p: number }[] }) {
  const W = 600, H = 140, t0 = hist[0].t, dt = Math.max(1, hist[hist.length - 1].t - t0);
  const pts = hist.map((h) => `${((h.t - t0) / dt) * W},${H - h.p * H}`).join(" ");
  return (<svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: 140 }}><line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="#223049" strokeDasharray="4" /><polyline points={pts} fill="none" stroke="#22c55e" strokeWidth="3" /></svg>);
}
