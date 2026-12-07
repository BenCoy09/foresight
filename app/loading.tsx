export default function Loading() {
  return (<div style={{ display: "grid", gap: 12, marginTop: 24 }}>{[0, 1, 2].map((i) => <div key={i} className="card" style={{ height: 96, opacity: 0.4 }} />)}</div>);
}
