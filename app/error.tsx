"use client";
export default function Error({ reset }: { reset: () => void }) {
  return (<div className="auth" style={{ textAlign: "center" }}><h1>Something went wrong</h1><p className="mut" style={{ marginBottom: 24 }}>Please try again.</p><button onClick={reset}>Try again</button></div>);
}
