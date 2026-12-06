import { ImageResponse } from "next/og";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", background: "#08090b", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 300, height: 300, borderRadius: 150, border: "40px solid #35f0a0", display: "flex", alignItems: "center", justifyContent: "center" }}><div style={{ width: 80, height: 80, borderRadius: 40, background: "#35f0a0" }} /></div></div>, size);
}
