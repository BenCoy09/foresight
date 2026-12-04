// One-time setup: creates the server builder wallet, funds it via the official faucet, enables live mode.
import fs from "fs";
import { Keypair } from "@solana/web3.js";
let env = fs.existsSync(".env") ? fs.readFileSync(".env", "utf8") : "";
const get = (k) => (env.match(new RegExp(`^${k}=(.*)$`, "m")) || [])[1]?.trim();
const set = (k, v) => { const re = new RegExp(`^${k}=.*$`, "m"); env = re.test(env) ? env.replace(re, `${k}=${v}`) : env + (env && !env.endsWith("\n") ? "\n" : "") + `${k}=${v}\n`; fs.writeFileSync(".env", env); };
const kp = get("BUILDER_KEY") ? Keypair.fromSecretKey(Buffer.from(get("BUILDER_KEY"), "base64")) : Keypair.generate();
set("BUILDER_KEY", Buffer.from(kp.secretKey).toString("base64"));
console.log("Builder wallet:", kp.publicKey.toBase58());
const r = await fetch("https://pm-amm-devnet.vercel.app/api/faucet", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallet: kp.publicKey.toBase58() }) });
const b = await r.json().catch(() => ({}));
console.log(r.ok ? `Faucet sent 1000 mUSDC${b.sol ? ` and ${b.sol} SOL` : ""}` : `Faucet ${r.status}: ${b.error || "failed"} (limit is 1 claim per hour per wallet)`);
console.log("The builder needs about 0.05 devnet SOL per market. If SOL is 0, get some at https://faucet.solana.com for the address above.");
set("MODE", "live");
console.log("\nDone. MODE=live is set in .env. Restart the app: npm run dev");
