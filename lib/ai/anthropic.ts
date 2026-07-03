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

// Sonnet 5: strong reasoning at low latency — the right tier for ranking and
// short executive briefings on every search.
export const MATCH_MODEL = "claude-sonnet-5";
