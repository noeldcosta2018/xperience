// Candidate matching for the internal talent marketplace (R4). Deterministic
// and pure so it is unit-testable and free to run without any external service.
// The score blends expertise fit (the dominant signal) with light institutional
// signals: whether the profile is validated, open to engage, and how much QF
// history it carries. Protected attributes are never part of the signal.

export type CandidateExpertise = { id: string; name: string };

export type MatchCandidate = {
  personId: string;
  fullName: string;
  expertise: CandidateExpertise[];
  openToEngage: boolean;
  validated: boolean;
  engagementCount: number;
};

export type OpportunitySpec = {
  requiredExpertiseIds: string[];
};

export type CandidateScore = {
  personId: string;
  fullName: string;
  score: number; // 0-100
  matched: string[]; // names of overlapping expertise
  rationale: string;
};

// Score one candidate against an opportunity's required expertise.
export function scoreCandidate(spec: OpportunitySpec, cand: MatchCandidate): CandidateScore {
  const required = new Set(spec.requiredExpertiseIds);
  const matched = cand.expertise.filter((e) => required.has(e.id)).map((e) => e.name);

  // Expertise fit carries up to 80 points: the share of the opportunity's
  // required expertise this person covers.
  const coverage = required.size > 0 ? matched.length / required.size : 0;
  let score = Math.round(coverage * 80);

  // Light institutional signals.
  if (cand.validated) score += 8;
  if (cand.openToEngage) score += 8;
  score += Math.min(4, cand.engagementCount); // recognised QF history, capped

  score = Math.max(0, Math.min(100, score));

  const bits: string[] = [];
  if (matched.length) bits.push(`covers ${matched.slice(0, 3).join(", ")}`);
  if (cand.openToEngage) bits.push("open to engage");
  if (cand.validated) bits.push("validated profile");
  if (cand.engagementCount > 0) bits.push(`${cand.engagementCount} QF engagements`);
  const rationale = bits.length ? bits.join(", ") : "limited overlap with the required expertise";

  return { personId: cand.personId, fullName: cand.fullName, score, matched, rationale };
}

// Rank candidates for an opportunity, best first, keeping only those with any
// expertise overlap (score-driven). Caller decides how many to persist.
export function rankCandidates(
  spec: OpportunitySpec,
  candidates: MatchCandidate[],
  limit = 12,
): CandidateScore[] {
  return candidates
    .map((c) => scoreCandidate(spec, c))
    .filter((c) => c.matched.length > 0)
    .sort((a, b) => b.score - a.score || a.fullName.localeCompare(b.fullName))
    .slice(0, limit);
}
