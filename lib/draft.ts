const PROMPT = (t: string) => `Turn this into a binary prediction market. Reply ONLY JSON: {"q":"clear yes/no question with a specific date","src":"objective resolution source","tag":"crypto|sports|politics|tech|other","days":number}\n\n${t}`;
const post = (url: string, body: any, headers: any = {}) => fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) }).then((r) => r.json());

// Free options first: Groq or Gemini. Optional paid: Anthropic. No key = rule-based fallback.
async function llm(t: string): Promise<string | null> {
  const { GROQ_API_KEY: g, GEMINI_API_KEY: m, ANTHROPIC_API_KEY: a, LLM_MODEL: model } = process.env;
  if (g) return (await post("https://api.groq.com/openai/v1/chat/completions", { model: model || "llama-3.3-70b-versatile", messages: [{ role: "user", content: PROMPT(t) }] }, { authorization: `Bearer ${g}` })).choices[0].message.content;
  if (m) return (await post(`https://generativelanguage.googleapis.com/v1beta/models/${model || "gemini-2.0-flash"}:generateContent?key=${m}`, { contents: [{ parts: [{ text: PROMPT(t) }] }] })).candidates[0].content.parts[0].text;
  if (a) return (await post("https://api.anthropic.com/v1/messages", { model: model || "claude-haiku-5-5", max_tokens: 400, messages: [{ role: "user", content: PROMPT(t) }] }, { "x-api-key": a, "anthropic-version": "2023-06-01" })).content[0].text;
  return null;
}

export async function draft(text: string) {
  const t = (text || "").trim();
  if (!t) throw new Error("Paste a headline or link");
  try { const out = await llm(t); if (out) return { draft: { ...JSON.parse(out.replace(/```json|```/g, "").trim()), ai: true } }; } catch { /* fall back to rules */ }
  const s = (t.startsWith("http") ? decodeURIComponent(t.split("?")[0].split("/").filter(Boolean).pop() || "").replace(/[-_]/g, " ") : t).replace(/\?$/, "");
  const to = s.match(/^(.+?)\s+to\s+(.+)$/i);
  const q = /^(will|is|does|can|are|do|has|have)\b/i.test(s) ? s + "?" : to ? `Will ${to[1]} ${to[2]}?` : `Will this prove true: ${s}?`;
  const tag = /btc|bitcoin|eth|sol|crypto|token/i.test(s) ? "crypto" : /win|vs|nba|nfl|match|cup|league/i.test(s) ? "sports" : /elect|vote|president|senate|bill/i.test(s) ? "politics" : /\bai\b|launch|apple|google|openai|release/i.test(s) ? "tech" : "other";
  return { draft: { q, src: tag === "crypto" ? "Pyth price feed at close" : "Creator, with public dispute window", tag, days: 7, ai: false } };
}
