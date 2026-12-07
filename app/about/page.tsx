import Link from "next/link";
export const metadata = { title: "Why Solana and the pm-AMM · Foresight" };
export default function About() {
  const C = ({ t, c }: { t: string; c: string }) => <div className="card"><b>{t}</b><p className="mut">{c}</p></div>;
  return (<><h1>Why Solana. Why the pm-AMM.</h1>
    <p className="mut">Foresight turns any headline into a market you can trade in seconds, with no wallet setup. Here is why it has to run on Solana, and why it uses the pm-AMM.</p>
    <h2>Why Solana</h2>
    <C t="Sub-cent fees make small bets possible" c="A $1 trade costs a fraction of a cent to settle. Prediction markets in group chats only work if a $1 or $5 stake makes economic sense." />
    <C t="Fast finality makes hourly markets possible" c="Trades confirm in about a second and winners are paid within moments of a market closing. That is what lets us run a new market every hour." />
    <C t="Every trade and settlement is verifiable" c="Markets, trades and settlements are public transactions. Anyone can check them on Solscan, so no one can quietly change an outcome. See the live list on the proof page." />
    <C t="Shared, composable liquidity" c="The pm-AMM is a public on-chain program. Our markets start with real liquidity and any other app can plug into the same pools." />
    <h2>Why the pm-AMM</h2>
    <C t="It is built for outcome tokens" c="YES and NO always sum to $1 and the price stays between 0 and 1, so the price is directly the market's probability." />
    <C t="Our core market is a price at a future time" c="Questions like 'Will BTC be above $X at 14:00?' depend on a price that moves like a random walk. The pm-AMM was designed by Paradigm researchers (Moallemi and Robinson) for outcomes with exactly that kind of Gaussian dynamics. We even start each price market at the probability that same model implies." />
    <C t="Always-on liquidity, with no market makers needed" c="An order book needs someone to quote both sides, which is hard for markets that live for one hour. The pm-AMM always quotes a price, so the first trade works at any time." />
    <C t="Better than the alternatives for this job" c="LMSR needs a fixed subsidy chosen up front for every market. Constant-product curves were not designed for outcomes that settle at 0 or 1. Parimutuel pools lock you in until the end, while an AMM lets you sell any time, which our Sell button does." />
    <C t="Liquidity adapts as the close approaches" c="The dynamic pm-AMM adjusts liquidity as time runs out, which is what makes short-dated markets practical." />
    <p className="mut">Traction and receipts: <Link href="/stats"><u>live stats</u></Link> · <Link href="/proof"><u>on-chain proof</u></Link> · <Link href="/markets"><u>try a market</u></Link></p></>);
}
