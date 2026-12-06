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
export const latestPrice = (feed: string) => priceAt(feed, "latest");
export async function priceAt(feed: string, tsSec: number | "latest"): Promise<number> {
  const headers: Record<string, string> = process.env.PYTH_API_KEY ? { authorization: `Bearer ${process.env.PYTH_API_KEY}` } : {};
  const r = await fetch(`${process.env.PYTH_URL || "https://hermes.pyth.network"}/v2/updates/price/${tsSec}?ids[]=${feed}&parsed=true`, { headers, cache: "no-store" });
  if (!r.ok) throw new Error("Pyth " + r.status);
  const p = ((await r.json()) as any).parsed?.[0]?.price;
  if (!p) throw new Error("No Pyth price returned");
  return Number(p.price) * Math.pow(10, p.expo);
}
