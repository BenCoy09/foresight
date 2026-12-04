export default function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return <span className="avatar" style={{ width: size, height: size, background: `linear-gradient(135deg,hsl(${h} 70% 55%),hsl(${(h + 70) % 360} 70% 30%))` }} />;
}
