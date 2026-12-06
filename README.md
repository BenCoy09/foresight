# Foresight

> Turn any headline into a prediction market. Trade it in seconds, with no wallet setup. Built on Solana.

![Solana](https://img.shields.io/badge/Solana-devnet-9945FF) ![Next.js](https://img.shields.io/badge/Next.js-14-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6) ![License](https://img.shields.io/badge/license-MIT-green)

**Live demo:** _add URL_ · **Demo video:** _add link_ · Built for the Solana **Perps and Prediction Markets** hackathon.

## The problem

Prediction markets have a distribution and onboarding problem. Creating a market is gated, trading requires a wallet and funded tokens, and resolution rules are often vague. Most people never place a first trade.

## What Foresight does

| Feature | Description |
| --- | --- |
| Create from any headline | Paste a headline or link. The market question, resolution source, category and deadline are drafted for you (LLM-assisted, with a rule-based fallback). |
| Zero-friction onboarding | Sign up with email. A Solana wallet is created automatically and funded with $100 of test USDC. |
| Transparent resolution | Outcomes are proposed publicly, then open to a dispute window by traders before payouts. |
| Live market pages | Odds chart, payout preview, activity feed, auto-refresh. |
| Shareable by design | Every market has a link with a live-odds preview image, plus one-tap Telegram and X sharing. |
| Accounts and wallet | Email verification, password reset, profile, leaderboard, QR deposit address, withdrawals. |

## Status

| Area | State |
| --- | --- |
| Web app, auth, profiles, wallet UI, dispute-window resolution | Done |
| Persistence (Neon Postgres, with local JSON fallback) | Done |
| Market pricing | Off-chain constant-product stand-in (demo mode) |
| On-chain trading on the official PREDICT pm-AMM (devnet) via `@pm-amm/sdk` | Integrated (`MODE=live`): create, swap with exact quotes, resolve, claim |
| Auto-resolution for crypto price markets: Pyth when an API key is set, otherwise Coinbase then Kraken public prices (price at the exact close time) | Done |
| Hourly auto-markets for BTC, ETH and SOL (Pyth-settled), starter markets open on-chain at first trade | Done |
| Selling positions before close (off-chain and on-chain via `yesToUsdc` / `noToUsdc`) | Done |

## Architecture

```mermaid
flowchart LR
  B[Browser] --> A[Next.js App Router and API routes]
  A --> E[Market engine]
  E --> N[(Neon Postgres)]
  E -.-> S[Solana devnet: pm-AMM program]
  A --> M[Gmail SMTP: verify and reset emails]
```

## Tech stack

Next.js 14 (App Router), TypeScript, Neon serverless Postgres, `@solana/web3.js`, Nodemailer, `qrcode`. Passwords are hashed with scrypt, and sessions use httpOnly cookies.

## Getting started

```bash
git clone <your-repo-url> && cd <repo>
npm install
cp .env.example .env     # fill in what you need; everything is optional locally
npm run dev              # http://localhost:3000
```

With no `DATABASE_URL`, data is stored in a local `data.json`. With no SMTP credentials, verification and reset links print to the terminal.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Production | Neon Postgres connection string |
| `APP_URL` | Production | Public URL used in email links |
| `SMTP_USER`, `SMTP_PASS` | Optional | Gmail address and App Password for real emails |
| `GROQ_API_KEY` or `GEMINI_API_KEY` | Optional | Free LLM for smarter market drafting |
| `DISPUTE_SEC` | Optional | Dispute window length in seconds (default 120) |
| `RPC_URL` | Optional | Solana devnet RPC (for example a Helius URL) |
| `MODE` | Optional | `demo` (default) or `live` for on-chain trading |
| `BUILDER_KEY` | Live mode | Server wallet that creates and resolves markets. Created by `node scripts/setup-builder.mjs` |

## Deploy (Vercel + Neon)

1. Push this repo to GitHub.
2. Import it at vercel.com/new.
3. Add the environment variables above, then deploy.
4. Set `APP_URL` to your deployment URL and redeploy.

## Project structure

```
app/            pages and API routes (App Router)
components/     UI components (Nav, Trade panel, Chart, Auth, Logo)
lib/engine.ts   markets, trading, auth, wallet, persistence
lib/draft.ts    headline to market drafting
lib/mail.ts     verification and reset emails
lib/onchain.ts  pm-AMM integration point
```

## Trust model

Every market states its resolution source before trading. The creator proposes an outcome, traders can dispute during the window, and payouts only happen after it closes.

## Roadmap

- On-chain trading and settlement through the pm-AMM program
- Pyth-based auto-resolution for price markets
- Non-custodial embedded wallets
- Telegram bot that posts markets into group chats

## Hackathon notes

Open source used: the PREDICT pm-AMM program, `@pm-amm/sdk`, and the official quote helper. Everything else in this repository (app, accounts, wallets, drafting, dispute-window resolution, persistence) was built during the hackathon. Solana makes small bets viable, since fees are fractions of a cent, so a $1 market in a group chat makes economic sense.

## Credits

- PREDICT pm-AMM program and `@pm-amm/sdk` by [sparkfun-labs/pm-amm](https://github.com/sparkfun-labs/pm-amm) (MIT). `lib/pm-amm-helpers.ts` is their official quote helper, copied unchanged.
- Based on the Paradigm paper [pm-AMM: A Prediction Market AMM](https://www.paradigm.xyz/2024/11/pm-amm) by Ciamac Moallemi and Dan Robinson

## License

MIT
