import Link from "next/link";
export default function NotFound() {
  return (<div className="auth" style={{ textAlign: "center" }}><h1>Page not found</h1><p className="mut" style={{ marginBottom: 24 }}>That page does not exist.</p><Link className="btn" href="/markets">Back to markets</Link></div>);
}
