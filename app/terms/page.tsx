export const metadata = { title: "Terms · Foresight" };
export default function Terms() {
  const P = ({ t, c }: { t: string; c: string }) => <div className="card"><b>{t}</b><p className="mut">{c}</p></div>;
  return (<><h1>Terms and disclaimer</h1>
    <P t="Test funds only" c="Foresight runs on Solana devnet. All balances are free test funds with no monetary value. No real money is ever deposited, traded or paid out." />
    <P t="Not financial advice" c="Markets, prices and rankings are for demonstration only. Nothing here is investment, legal or financial advice." />
    <P t="Wallets" c="Each account gets a custodial devnet wallet, stored encrypted. Never send real assets to these addresses." />
    <P t="Data we keep" c="Your email, display name, wallet address and trades. We use them only to run the app. Contact the team to have an account deleted." />
    <P t="As is" c="This is a hackathon project provided as is, without warranty. Markets may resolve incorrectly, and data may be reset at any time." /></>);
}
