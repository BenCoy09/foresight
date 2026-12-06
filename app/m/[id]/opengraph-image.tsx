import { hydrate } from "@/lib/engine";
import { ImageResponse } from "next/og";
import { getMarket, price } from "@/lib/engine";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const size = { width: 1200, height: 630 }; export const contentType = "image/png";
export default async function Image({ params }: { params: { id: string } }) { await hydrate();
  const m = getMarket(params.id), p = m ? Math.round(price(m) * 100) : 50;
  return new ImageResponse(<div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", height: "100%", background: "#0b0f17", color: "#fff", padding: 80 }}>
    <div style={{ display: "flex", fontSize: 60, fontWeight: 700 }}>{m ? m.q : "Market"}</div>
    <div style={{ display: "flex", marginTop: 40, fontSize: 76, color: "#22c55e" }}>{`YES ${p}%  ·  NO ${100 - p}%`}</div></div>, size);
}
