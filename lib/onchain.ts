// Live mode: the official PREDICT pm-AMM (devnet) via @pm-amm/sdk.
// A server "builder" wallet creates and resolves markets. Each user's custodial wallet trades with send.swap.
// Shares and fees come from the official exact quote (quoteSwap), so no extra token-account reads are needed.
// chainId is stored as "marketId|marketPda".
import { AnchorProvider, Wallet } from "@anchor-lang/core";
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { getAssociatedTokenAddressSync } from "@solana/spl-token";
import { PmAmmClient } from "@pm-amm/sdk";
import { marketState, minOutput, quoteSwap } from "./pm-amm-helpers";

export const LIVE = process.env.MODE === "live";
const PROGRAM_ID = new PublicKey("GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y");
const USDC_MINT = new PublicKey("3WQ8hCqTNwjrh8WzE2XyoZoUrd1miPcwWfMkmFPUMEWZ"); // devnet mock USDC, 6 dp
const FAUCET = "https://pm-amm-devnet.vercel.app/api/faucet";
const conn = () => new Connection(process.env.RPC_URL || "https://api.devnet.solana.com", "confirmed");
const client = (kp: Keypair) => PmAmmClient.fromProvider(new AnchorProvider(conn(), new Wallet(kp), { commitment: "confirmed" }), PROGRAM_ID, USDC_MINT);
const builder = () => {
  if (!process.env.BUILDER_KEY) throw new Error("Run: node scripts/setup-builder.mjs (BUILDER_KEY missing)");
  return Keypair.fromSecretKey(Buffer.from(process.env.BUILDER_KEY, "base64"));
};
const pdaOf = (chainId: string) => new PublicKey(chainId.split("|")[1]);
const sigOf = (res: any): string => (typeof res === "string" ? res : res?.signature || res?.sig || "");
const clamp = (p: number) => Math.min(0.99, Math.max(0.01, p));

// Makes sure a wallet can pay network fees. The builder wallet sponsors every user, so users never need to find SOL themselves.
async function topUpSol(kp: Keypair) {
  const c = conn(), bal = await c.getBalance(kp.publicKey), b = builder();
  if (b.publicKey.equals(kp.publicKey)) {
    if (bal < 50_000_000) throw new Error("The builder wallet is low on SOL. Add devnet SOL at faucet.solana.com: " + kp.publicKey.toBase58());
    return;
  }
  if (bal >= 15_000_000) return;
  if ((await c.getBalance(b.publicKey)) < 60_000_000) throw new Error("The builder wallet is low on SOL. Add devnet SOL at faucet.solana.com: " + b.publicKey.toBase58());
  await sendAndConfirmTransaction(c, new Transaction().add(SystemProgram.transfer({ fromPubkey: b.publicKey, toPubkey: kp.publicKey, lamports: 30_000_000 })), [b], { commitment: "confirmed" });
}

// Tops up mUSDC through the official faucet, then makes sure the wallet has SOL for fees.
async function fund(kp: Keypair, needUsdc: number) {
  const ata = getAssociatedTokenAddressSync(USDC_MINT, kp.publicKey);
  let usdc = 0; try { usdc = Number((await conn().getTokenAccountBalance(ata)).value.uiAmount); } catch { /* no token account yet */ }
  if (usdc < needUsdc) {
    const r = await fetch(FAUCET, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet: kp.publicKey.toBase58() }) });
    const b: any = await r.json().catch(() => ({}));
    if (!r.ok && r.status !== 429) throw new Error("Faucet: " + (b.error || r.status));
    if (b.signature) await conn().confirmTransaction(b.signature, "confirmed");
  }
  await topUpSol(kp);
}

export const chain = {
  async builderInfo() {
    try { const b = builder(); return { address: b.publicKey.toBase58(), sol: (await conn().getBalance(b.publicKey)) / 1e9 }; } catch (e: any) { return { error: e.message }; }
  },
  // Creates a market seeded with 50 mUSDC. The program requires a duration of at least 300 s.
  async createMarket(question: string, closesMs: number, p = 0.5): Promise<string> {
    const kp = builder(); await fund(kp, 50);
    const durationSecs = Math.max(300, Math.ceil((closesMs - Date.now()) / 1000));
    const { marketId, marketPda } = await client(kp).send.createMarket({ name: question.slice(0, 64), durationSecs, initialPriceBps: Math.round(Math.min(0.95, Math.max(0.05, p)) * 10000), depositUsdc: 50 });
    return `${marketId}|${marketPda}`;
  },
  // Buys YES or NO with mUSDC using the official exact quote (2% fee included).
  async buy(secret: string, chainId: string, side: "yes" | "no", amt: number) {
    const kp = Keypair.fromSecretKey(Buffer.from(secret, "base64")), c = client(kp), market = pdaOf(chainId);
    await fund(kp, amt);
    const dir = side === "yes" ? "usdcToYes" : "usdcToNo", raw = Math.round(amt * 1e6);
    const q = quoteSwap(await c.fetchMarket(market), dir, raw);
    const sig = sigOf(await c.send.swap(market, dir, raw, minOutput(q)));
    const shares = q.out / 1e6;
    if (!(shares > 0)) throw new Error("Trade returned no shares");
    return { shares, fee: q.fee / 1e6, sig, wallet: kp.publicKey.toBase58(), pYes: clamp(marketState(await c.fetchMarket(market)).price) };
  },
  // Sells shares back to the pool for mUSDC, again with an exact quote.
  async sell(secret: string, chainId: string, side: "yes" | "no", shares: number) {
    const kp = Keypair.fromSecretKey(Buffer.from(secret, "base64")), c = client(kp), market = pdaOf(chainId);
    await fund(kp, 0);
    const dir = side === "yes" ? "yesToUsdc" : "noToUsdc", raw = Math.floor(shares * 1e6);
    const q = quoteSwap(await c.fetchMarket(market), dir, raw);
    const sig = sigOf(await c.send.swap(market, dir, raw, minOutput(q)));
    const proceeds = q.out / 1e6;
    if (!(proceeds > 0)) throw new Error("Sale returned nothing");
    return { proceeds, fee: q.fee / 1e6, sig, wallet: kp.publicKey.toBase58(), pYes: clamp(marketState(await c.fetchMarket(market)).price) };
  },
  // Only works after the market's end time; the app retries until it succeeds.
  async resolve(chainId: string, outcome: "yes" | "no"): Promise<string> {
    return sigOf(await client(builder()).send.resolveMarket(pdaOf(chainId), outcome));
  },
  // Winners redeem their tokens for mUSDC on-chain.
  async claim(secret: string, chainId: string): Promise<void> {
    const kp = Keypair.fromSecretKey(Buffer.from(secret, "base64"));
    await fund(kp, 0); await client(kp).send.claimWinnings(pdaOf(chainId));
  },
};
