// LIVE MODE: wire the real pm-AMM here (copy its IDL, use @coral-xyz/anchor), then set MODE=live.
export const LIVE = process.env.MODE === "live";
const todo = (): never => { throw new Error("Wire the pm-AMM IDL in lib/onchain.ts"); };
export const chain = {
  async createMarket(_q: string): Promise<string> { return todo(); },
  async buy(_secret: string, _market: string, _side: "yes" | "no", _usdc: number): Promise<number> { return todo(); },
  async resolve(_market: string, _outcome: "yes" | "no"): Promise<void> { return todo(); },
};
