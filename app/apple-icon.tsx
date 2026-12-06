import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", background: "#08090b", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 104, height: 104, borderRadius: 52, border: "14px solid #35f0a0", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 28, height: 28, borderRadius: 14, background: "#35f0a0" }} /></div></div>, size);
}
