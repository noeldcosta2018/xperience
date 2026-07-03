import Anthropic from "@anthropic-ai/sdk";

// Central Anthropic client. Returns null when ANTHROPIC_API_KEY is absent so
// callers can fall back to a local scorer (dev without a key, or if the key is
// ever unset). Set the key in the environment (Vercel project settings) to make
// the talent intelligence run "live · by Claude".
let cached: Anthropic | null | undefined;

export function getAnthropic(): Anthropic | null {
  if (cached !== undefined) return cached;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  cached = apiKey ? new Anthropic({ apiKey }) : null;
  return cached;
}

export function hasClaude(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

// Model used for ranking and briefings. Fast tier for low-latency search.
export const MATCH_MODEL = "claude-haiku-4-5-20251001";
