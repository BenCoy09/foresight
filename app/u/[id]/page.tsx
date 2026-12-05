import { hydrate } from "@/lib/engine";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import { getUser, sessionUser, userStats } from "@/lib/engine";
export const dynamic = "force-dynamic";
export default async function P({ params }: { params: { id: string } }) { await hydrate();
  const u = getUser(params.id); if (!u) return (<div className="auth" style={{ textAlign: "center" }}><h1>Profile not found</h1><p className="mut" style={{ marginBottom: 24 }}>We couldn't load this profile. If it is your account, try signing out and back in.</p><Link className="btn" href="/settings">Go to settings</Link></div>);
  const s = userStats(params.id), own = sessionUser(cookies().get("sid")?.value) === params.id;
  const St = ({ k, v }: any) => <div className="card" style={{ margin: 0 }}><div className="mut">{k}</div><div style={{ fontSize: 24, fontWeight: 800 }}>{v}</div></div>;
  return (<>
    <div className="row" style={{ gap: 18, margin: "12px 0 24px" }}><Avatar name={u.name} size={72} /><div><h1 style={{ margin: 0 }}>{u.name}</h1><div className="mut">{u.bio || "No bio yet"} · Joined {new Date(u.joined).toLocaleDateString()}</div></div>{own && <Link className="btn ghost sp" href="/settings">Edit profile</Link>}</div>
    <div className="g4"><St k="Balance" v={`$${u.bal.toFixed(2)}`} /><St k="Trades" v={s.trades} /><St k="Volume" v={`$${s.volume.toFixed(0)}`} /><St k="Win rate" v={s.winRate === null ? "–" : `${Math.round(s.winRate * 100)}%`} /></div>
    <h2>Markets created</h2>{s.created.length === 0 && <div className="mut">None yet.</div>}{s.created.map((m) => <Link key={m.id} href={`/m/${m.id}`} className="card">{m.q}</Link>)}
    <h2>Recent trades</h2>{s.bets.length === 0 && <div className="mut">No trades yet.</div>}{s.bets.map((b, i) => <Link key={i} href={`/m/${b.m.id}`} className="card row"><span className="tag" style={{ color: b.side === "yes" ? "var(--yes)" : "var(--no)" }}>{b.side.toUpperCase()}</span>{b.m.q}<span className="sp mut">${b.amt}</span></Link>)}
  </>);
}
