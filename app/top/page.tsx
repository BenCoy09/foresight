import { hydrate } from "@/lib/engine";
import Link from "next/link";
import Avatar from "@/components/Avatar";
import { leaderboard } from "@/lib/engine";
export const dynamic = "force-dynamic";
export default async function Top() { await hydrate();
  return (<><h1>Leaderboard</h1><p className="mut">Top traders by balance.</p>{leaderboard().map((u, i) => <Link key={u.id} href={`/u/${u.id}`} className="card row"><b style={{ width: 24 }}>{i + 1}</b><Avatar name={u.name} />{u.name}<span className="sp" style={{ fontWeight: 700 }}>${u.bal.toFixed(2)}</span></Link>)}</>);
}
