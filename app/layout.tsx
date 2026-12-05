import "./globals.css";
import { Inter } from "next/font/google";
import Nav from "@/components/Nav";
import BottomNav from "@/components/BottomNav";
const inter = Inter({ subsets: ["latin"], variable: "--font" });
export const metadata = { title: "Foresight: trade on what happens next", description: "Turn any headline into a prediction market. Built on Solana." };
export default function L({ children }: { children: React.ReactNode }) {
  return (<html lang="en" className={inter.variable}><body><Nav /><main>{children}</main><BottomNav /><footer className="mut">Foresight · Built for the Solana Perps and Prediction Markets hackathon · Devnet demo, test funds only</footer></body></html>);
}
