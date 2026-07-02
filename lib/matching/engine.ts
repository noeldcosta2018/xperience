// AI-assisted candidate matching behind a swappable engine interface.
//
// Default: HeuristicMatchEngine — a deterministic, keyless, LOCAL matcher that
// scores keyword overlap between a position's criteria and each candidate's
// expertise/tags/region/bio. No external calls, no data egress.
//
// Production swap (documented, not enabled): a PgVectorClaudeMatchEngine that
// embeds profiles + position criteria in Supabase pgvector, retrieves the top-N
// by similarity, then has Claude re-rank with a one-line rationale. It plugs in
// behind this same interface once an API key + data-residency sign-off exist
// (docs flag CONFIRM). Same pattern as the voice engine's Azure swap (#7).
//
// Fairness (decision): protected attributes — gender and Demographic-category
// tags — are NEVER part of the signal. Callers must exclude them before scoring;
// this engine only consumes the fields below, none of which are protected.

export type PositionSignal = {
  title: string;
  type: string;
  description: string | null;
  criteria: string | null;
};

export type CandidateSignal = {
  personId: string;
  fullName: string;
  expertise: string[];
  // Non-demographic tag names only (caller must exclude Demographic category).
  tags: string[];
  region: string | null;
  bio: string | null;
  hasQfInvolvement: boolean;
};

export type Suggestion = {
  personId: string;
  fullName: string;
  score: number;
  rationale: string;
};

export interface MatchEngine {
  suggest(
    position: PositionSignal,
    candidates: CandidateSignal[],
    topN: number,
  ): Suggestion[];
}

const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "who", "has", "are",
  "needs", "need", "role", "position", "seat", "board", "advisory", "leadership",
  "experience", "expertise", "candidate", "strong", "must", "should", "will",
]);

function tokenize(text: string): Set<string> {
  const out = new Set<string>();
  for (const raw of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length > 2 && !STOPWORDS.has(raw)) out.add(raw);
  }
  return out;
}

export class HeuristicMatchEngine implements MatchEngine {
  suggest(
    position: PositionSignal,
    candidates: CandidateSignal[],
    topN: number,
  ): Suggestion[] {
    const positionTokens = tokenize(
      [position.title, position.type, position.description ?? "", position.criteria ?? ""].join(" "),
    );

    const scored = candidates.map((c) => {
      // Candidate signal — protected attributes deliberately absent.
      const candidateTokens = tokenize(
        [c.expertise.join(" "), c.tags.join(" "), c.region ?? "", c.bio ?? ""].join(" "),
      );
      const matched = [...candidateTokens].filter((t) => positionTokens.has(t));
      const qfBonus = c.hasQfInvolvement ? 1 : 0;
      const score = matched.length * 10 + qfBonus * 5;

      const parts: string[] = [];
      if (matched.length > 0) parts.push(`shared: ${matched.slice(0, 3).join(", ")}`);
      if (c.hasQfInvolvement) parts.push("prior QF involvement");
      const rationale =
        parts.length > 0 ? parts.join("; ") : "no strong overlap with the criteria";

      return { personId: c.personId, fullName: c.fullName, score, rationale };
    });

    // Deterministic order: score desc, then personId for stable ties.
    scored.sort((a, b) => b.score - a.score || a.personId.localeCompare(b.personId));
    return scored.filter((s) => s.score > 0).slice(0, topN);
  }
}

export const defaultMatchEngine: MatchEngine = new HeuristicMatchEngine();
