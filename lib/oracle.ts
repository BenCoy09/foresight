// Pyth price feeds (Hermes). Feed IDs confirmed against Pyth documentation.
const FEEDS: Record<string, [string, string]> = {
  btc: ["BTC/USD", "0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43"],
  eth: ["ETH/USD", "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace"],
  sol: ["SOL/USD", "0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d"],
};
const ALIAS: [RegExp, string][] = [[/\b(bitcoin|btc)\b/i, "btc"], [/\b(ethereum|ether|eth)\b/i, "eth"], [/\b(solana|sol)\b/i, "sol"]];

// Detects "<asset> ... $<price>" in a question. Rule: price at close >= threshold is YES (or < threshold for below-type questions).
export function parseOracle(q: string) {
  const a = ALIAS.find(([re]) => re.test(q)); if (!a) return null;
  const m = q.match(/\$\s?(\d[\d,]*\.?\d*)\s*([km])?\b/i); if (!m) return null;
  let n = parseFloat(m[1].replace(/,/g, "")); if (m[2]) n *= m[2].toLowerCase() === "k" ? 1e3 : 1e6;
  if (!(n > 0)) return null;
  const dir: "above" | "below" = /\b(below|under|less than|drop|fall|dip)\b/i.test(q) ? "below" : "above";
  return { pair: FEEDS[a[1]][0], feed: FEEDS[a[1]][1], threshold: n, dir };
}

// The Pyth price at an exact past time, so anyone can verify the settlement.
export const feedFor = (k: string) => FEEDS[k];
export const latestPrice = (feed: string, pair?: string) => priceAt(feed, "latest", pair);
// Pyth when an API key is set (Pyth now requires one); otherwise free public prices from Coinbase, then Kraken.
export const used = { source: "" }; // which source produced the most recent price
export async function priceAt(feed: string, tsSec: number | "latest", pair?: string): Promise<number> {
  if (process.env.PYTH_API_KEY || !pair) {
    try { const p = await pythAt(feed, tsSec); used.source = "Pyth"; return p; }
    catch (e: any) { if (!pair) throw e; /* key expired or service down: use the free sources below */ }
  }
  const errs: string[] = [];
  for (const [name, f] of [["Coinbase", coinbase], ["Kraken", kraken]] as const) {
    try { const p = await f(pair!, tsSec); used.source = name; return p; } catch (e: any) { errs.push(e.message); }
  }
  throw new Error("No price source reachable: " + errs.join("; "));
}
const UA = { "user-agent": "foresight-app", accept: "application/json" };
// Settlement price = close of the 1-minute candle that ends at the market's close time.
async function coinbase(pair: string, ts: number | "latest"): Promise<number> {
  const id = pair.replace("/", "-");
  if (ts === "latest") { const r = await fetch(`https://api.exchange.coinbase.com/products/${id}/ticker`, { headers: UA, cache: "no-store" }); if (!r.ok) throw new Error("Coinbase " + r.status); return Number(((await r.json()) as any).price); }
  const t0 = Math.floor(ts / 60) * 60 - 60, iso = (s: number) => new Date(s * 1000).toISOString();
  const r = await fetch(`https://api.exchange.coinbase.com/products/${id}/candles?granularity=60&start=${iso(t0)}&end=${iso(t0 + 60)}`, { headers: UA, cache: "no-store" });
  if (!r.ok) throw new Error("Coinbase " + r.status);
  const c = (await r.json()) as number[][], k = c.find((x) => x[0] === t0);
  if (!k) throw new Error("Coinbase: no candle yet");
  return Number(k[4]);
}
async function kraken(pair: string, ts: number | "latest"): Promise<number> {
  const id = ({ "BTC/USD": "XBTUSD", "ETH/USD": "ETHUSD", "SOL/USD": "SOLUSD" } as Record<string, string>)[pair];
  if (!id) throw new Error("Kraken: unsupported pair");
  if (ts === "latest") { const r = await fetch(`https://api.kraken.com/0/public/Ticker?pair=${id}`, { headers: UA, cache: "no-store" }); const j: any = await r.json(); const v: any = Object.values(j.result || {})[0]; if (!v) throw new Error("Kraken: no ticker"); return Number(v.c[0]); }
  const t0 = Math.floor(ts / 60) * 60 - 60;
  const r = await fetch(`https://api.kraken.com/0/public/OHLC?pair=${id}&interval=1&since=${t0 - 60}`, { headers: UA, cache: "no-store" });
  const j: any = await r.json(), rows: any[][] = (Object.values(j.result || {}).find(Array.isArray) as any) || [], k = rows.find((x) => x[0] === t0);
  if (!k) throw new Error("Kraken: no candle yet");
  return Number(k[4]);
}
async function pythAt(feed: string, tsSec: number | "latest"): Promise<number> {
  const headers: Record<string, string> = process.env.PYTH_API_KEY ? { authorization: `Bearer ${process.env.PYTH_API_KEY}` } : {};
  const r = await fetch(`${process.env.PYTH_URL || (process.env.PYTH_API_KEY ? "https://pyth.dourolabs.app/hermes" : "https://hermes.pyth.network")}/v2/updates/price/${tsSec}?ids[]=${feed.replace(/^0x/, "")}&parsed=true`, { headers, cache: "no-store" });
  if (!r.ok) throw new Error("Pyth " + r.status);
  const p = ((await r.json()) as any).parsed?.[0]?.price;
  if (!p) throw new Error("No Pyth price returned");
  return Number(p.price) * Math.pow(10, p.expo);
}

// Starting probability for a price market, from the live price and time left (lognormal model, zero drift).
// Annualised volatility is an assumption; traders then move the price from there.
const VOL: Record<string, number> = { "BTC/USD": 0.55, "ETH/USD": 0.75, "SOL/USD": 0.95 };
function erf(x: number) { const s = Math.sign(x); x = Math.abs(x); const t = 1 / (1 + 0.3275911 * x); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)); }
export async function fairProb(pair: string, feed: string, threshold: number, dir: "above" | "below", closesMs: number): Promise<number> {
  const S = await latestPrice(feed, pair), T = Math.max(closesMs - Date.now(), 60000) / (365 * 24 * 3600 * 1000);
  const d = Math.log(S / threshold) / ((VOL[pair] || 0.8) * Math.sqrt(T)), pAbove = 0.5 * (1 + erf(d / Math.SQRT2));
  return Math.min(0.97, Math.max(0.03, dir === "above" ? pAbove : 1 - pAbove));
}
