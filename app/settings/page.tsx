"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { post } from "@/lib/api";
export default function Settings() {
  const r = useRouter(), [u, setU] = useState<any>(null), [name, setName] = useState(""), [bio, setBio] = useState(""), [msg, setMsg] = useState("");
  useEffect(() => { post("me").then((x) => { if (!x.user) return r.push("/login"); setU(x.user); setName(x.user.name); setBio(x.user.bio); }); }, []);
  const save = async () => { const x = await post("profile", { name, bio }); setMsg(x.ok ? "✓ Saved" : x.error); window.dispatchEvent(new Event("bal")); };
  const out = async () => { await post("logout"); window.dispatchEvent(new Event("bal")); r.push("/"); r.refresh(); };
  if (!u) return null;
  return (<div className="auth"><h1>Settings</h1>
    <label>Display name</label><input value={name} onChange={(e) => setName(e.target.value)} />
    <label>Bio</label><textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What do you predict well?" />
    <div className="row"><button onClick={save}>Save changes</button><button className="ghost" onClick={() => r.push(`/u/${u.id}`)}>View profile</button></div>
    <p className="mut">{msg}</p><hr style={{ border: 0, borderTop: "1px solid var(--bd)", margin: "24px 0" }} /><button className="ghost" onClick={out}>Sign out</button></div>);
}
