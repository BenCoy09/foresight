import Link from "next/link";
import { verifyEmail, hydrate, flush } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export default async function V({ searchParams }: { searchParams: { token?: string } }) {
  await hydrate();
  let err = ""; try { verifyEmail(searchParams.token || ""); } catch (e: any) { err = e.message; }
  await flush();
  return (<div className="auth" style={{ textAlign: "center" }}><h1>{err ? "Link problem" : "Email verified ✓"}</h1><p className="mut" style={{ marginBottom: 24 }}>{err || "You're all set. Withdrawals are unlocked."}</p><Link className="btn" href="/fund">Go to wallet</Link></div>);
}
