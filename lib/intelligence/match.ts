import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic, MATCH_MODEL } from "@/lib/ai/anthropic";
import type { CandidateSignal } from "./candidates";

export type RankedMatch = {
  id: string;
  matchPercent: number;
  rationale: string;
  highlightSkills: string[];
};

export type RankResult = { matches: RankedMatch[]; live: boolean };

// Rank candidates against a plain-language need. Uses Claude when a key is
// present ("live"); otherwise a deterministic local scorer so the feature still
// works with no key/cost.
export async function rankMatches(
  query: string,
  candidates: CandidateSignal[],
  topN = 6,
  locale: "en" | "ar" = "en",
): Promise<RankResult> {
  const client = getAnthropic();
  if (client && candidates.length) {
    try {
      const matches = await rankWithClaude(client, query, candidates, topN, locale);
      if (matches.length) return { matches, live: true };
    } catch (err) {
      console.error("[intelligence] Claude ranking failed; using local scorer:", err);
    }
  }
  return { matches: rankHeuristic(query, candidates, topN), live: false };
}

const MATCH_TOOL: Anthropic.Tool = {
  name: "return_matches",
  description: "Return the candidates who can genuinely help, ranked best first.",
  input_schema: {
    type: "object",
    properties: {
      matches: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: "The candidate id, exactly as given." },
            matchPercent: {
              type: "integer",
              description: "How well this person fits the need, 0-100.",
            },
            rationale: {
              type: "string",
              description:
                "One specific sentence (max ~160 chars) on why they fit — reference their actual expertise.",
            },
            highlightSkills: {
              type: "array",
              items: { type: "string" },
              description: "1-4 of THIS candidate's listed skills most relevant to the need.",
            },
          },
          required: ["id", "matchPercent", "rationale", "highlightSkills"],
        },
      },
    },
    required: ["matches"],
  },
};

async function rankWithClaude(
  client: Anthropic,
  query: string,
  candidates: CandidateSignal[],
  topN: number,
  locale: "en" | "ar",
): Promise<RankedMatch[]> {
  const system =
    "You are the Qatar Foundation Talent Intelligence engine. Given a need described in plain language " +
    "and a list of candidate experts (each with skills, a short bio, and selected publications), find the " +
    "people who can actually help and score how well each fits from 0 to 100 based on demonstrated expertise, " +
    "relevance and seniority. Only return genuinely relevant candidates (up to " +
    topN +
    "), best first, omitting weak fits. Never use or infer demographic or protected attributes. Each rationale " +
    "must be one specific sentence grounded in the candidate's real expertise. " +
    "Never use em dashes; use commas or periods instead." +
    (locale === "ar" ? " Write every rationale in Modern Standard Arabic." : "");

  const user =
    `NEED:\n${query}\n\n` +
    `CANDIDATES (JSON array):\n${JSON.stringify(candidates)}\n\n` +
    `Return your ranked matches via the return_matches tool.`;

  const resp = await client.messages.create({
    model: MATCH_MODEL,
    max_tokens: 1600,
    system,
    tools: [MATCH_TOOL],
    tool_choice: { type: "tool", name: "return_matches" },
    messages: [{ role: "user", content: user }],
  });

  const tool = resp.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === "tool_use" && b.name === "return_matches",
  );
  if (!tool) return [];

  const raw = (tool.input as { matches?: unknown }).matches;
  if (!Array.isArray(raw)) return [];

  const byId = new Map(candidates.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const matches: RankedMatch[] = [];
  for (const m of raw) {
    const item = m as Partial<RankedMatch>;
    const cand = typeof item.id === "string" ? byId.get(item.id) : undefined;
    if (!cand || seen.has(cand.id)) continue;
    seen.add(cand.id);
    const skillSet = new Set(cand.skills.map((s) => s.toLowerCase()));
    const highlight = Array.isArray(item.highlightSkills)
      ? item.highlightSkills.filter((s) => typeof s === "string" && skillSet.has(s.toLowerCase()))
      : [];
    matches.push({
      id: cand.id,
      matchPercent: clampPct(item.matchPercent),
      rationale: (item.rationale ?? "").toString().trim() || "Relevant expertise for this need.",
      highlightSkills: highlight.length ? highlight.slice(0, 4) : cand.skills.slice(0, 3),
    });
  }
  return matches.sort((a, b) => b.matchPercent - a.matchPercent).slice(0, topN);
}

function clampPct(v: unknown): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

// ---- local fallback -------------------------------------------------------

const STOP = new Set([
  "the", "a", "an", "for", "of", "to", "and", "or", "who", "can", "someone",
  "with", "in", "on", "is", "are", "need", "looking", "expert", "person",
  "people", "that", "this", "we", "our", "help", "build", "work", "works",
]);

function tokenize(s: string): string[] {
  return (s.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((t) => t.length > 2 && !STOP.has(t));
}

function rankHeuristic(
  query: string,
  candidates: CandidateSignal[],
  topN: number,
): RankedMatch[] {
  const qTokens = [...new Set(tokenize(query))];
  const scored = candidates.map((c) => {
    const hay = [c.skills.join(" "), c.headline, c.bio, c.publications.join(" ")]
      .join(" ")
      .toLowerCase();
    const matchedSkills: string[] = [];
    for (const sk of c.skills) {
      if (tokenize(sk).some((t) => qTokens.includes(t))) matchedSkills.push(sk);
    }
    const hits = qTokens.filter((t) => hay.includes(t)).length;
    const coverage = qTokens.length ? hits / qTokens.length : 0;
    const signal = Math.min(0.1, c.publicationCount / 1200 + c.engagementCount / 400);
    const base = hits > 0 ? 0.58 + coverage * 0.38 : 0.2 + Math.min(0.28, matchedSkills.length * 0.12);
    const pct = Math.round(Math.min(0.97, base + signal) * 100);
    const highlight = matchedSkills.length ? matchedSkills.slice(0, 4) : c.skills.slice(0, 2);
    const rationale = matchedSkills.length
      ? `Direct expertise in ${matchedSkills.slice(0, 3).join(", ")}${
          c.publicationCount ? `, with ${c.publicationCount} publications` : ""
        }.`
      : `${c.headline || "Experienced specialist"} with adjacent expertise in ${c.skills
          .slice(0, 2)
          .join(" and ")}.`;
    return { id: c.id, matchPercent: pct, rationale, highlightSkills: highlight };
  });
  return scored.sort((a, b) => b.matchPercent - a.matchPercent).slice(0, topN);
}
