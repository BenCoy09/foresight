export default function Logo({ size = 26 }: { size?: number }) {
  return (<svg width={size} height={size} viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="13" stroke="#1f2329" strokeWidth="3" /><circle className="ring" cx="16" cy="16" r="13" stroke="#35f0a0" strokeWidth="3" strokeLinecap="round" pathLength="100" style={{ transform: "rotate(-90deg)", transformOrigin: "center" }} /><circle className="dot" cx="16" cy="16" r="4" fill="#35f0a0" /></svg>);
}
