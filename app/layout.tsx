import "./globals.css";
import { Inter } from "next/font/google";
import Nav from "@/components/Nav";
import BottomNav from "@/components/BottomNav";
import Link from "next/link";
import ResultsBanner from "@/components/ResultsBanner";
const inter = Inter({ subsets: ["latin"], variable: "--font" });
export const metadata = { title: "Foresight: trade on what happens next", description: "Turn any headline into a prediction market. Built on Solana.", appleWebApp: { capable: true, title: "Foresight", statusBarStyle: "black-translucent" } };
export default function L({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className={inter.variable}><body><Nav /><main><ResultsBanner />{children}</main><BottomNav /><footer className="mut">Foresight · Built for the Solana Perps and Prediction Markets hackathon · Devnet demo, test funds only · <Link href="/about">Why Solana</Link> · <Link href="/terms">Terms</Link> · <Link href="/stats">Traction</Link> · <Link href="/proof">On-chain proof</Link></footer></body></html>);
}
