"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const T = [["/markets", "Markets", "◉"], ["/create", "Create", "＋"], ["/portfolio", "Portfolio", "▤"], ["/top", "Ranks", "★"], ["/fund", "Wallet", "◈"]];
export default function BottomNav() {
  const p = usePathname();
  return (<div className="tabs">{T.map(([h, l, i]) => <Link key={h} href={h} className={p.startsWith(h) ? "on" : ""}><span>{i}</span>{l}</Link>)}</div>);
}
