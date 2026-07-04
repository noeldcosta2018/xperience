import { describe, it, expect } from "vitest";
import { scoreCandidate, rankCandidates, type MatchCandidate } from "@/lib/marketplace/matching";

const AI = { id: "e-ai", name: "Artificial Intelligence" };
const NLP = { id: "e-nlp", name: "Arabic NLP" };
const HEALTH = { id: "e-health", name: "Health Informatics" };

function cand(over: Partial<MatchCandidate> & { personId: string }): MatchCandidate {
  return {
    fullName: over.personId,
    expertise: [],
    openToEngage: false,
    validated: false,
    engagementCount: 0,
    ...over,
  };
}

describe("scoreCandidate", () => {
  const spec = { requiredExpertiseIds: [AI.id, NLP.id] };

  it("rewards full expertise coverage plus institutional signals", () => {
    const r = scoreCandidate(
      spec,
      cand({ personId: "a", expertise: [AI, NLP], validated: true, openToEngage: true, engagementCount: 10 }),
    );
    // 80 (full coverage) + 8 validated + 8 open + 4 (capped engagements) = 100
    expect(r.score).toBe(100);
    expect(r.matched).toEqual([AI.name, NLP.name]);
  });

  it("scales with partial coverage", () => {
    const full = scoreCandidate(spec, cand({ personId: "f", expertise: [AI, NLP] }));
    const half = scoreCandidate(spec, cand({ personId: "h", expertise: [AI] }));
    expect(full.score).toBeGreaterThan(half.score);
    expect(half.matched).toEqual([AI.name]);
  });

  it("gives no overlap an empty match set", () => {
    const r = scoreCandidate(spec, cand({ personId: "x", expertise: [HEALTH] }));
    expect(r.matched).toEqual([]);
  });
});

describe("rankCandidates", () => {
  const spec = { requiredExpertiseIds: [AI.id, NLP.id] };

  it("drops zero-overlap candidates, sorts best first, respects the limit", () => {
    const candidates = [
      cand({ personId: "strong", expertise: [AI, NLP], validated: true }),
      cand({ personId: "weak", expertise: [AI] }),
      cand({ personId: "none", expertise: [HEALTH] }),
    ];
    const ranked = rankCandidates(spec, candidates, 5);
    expect(ranked.map((r) => r.personId)).toEqual(["strong", "weak"]);
    expect(ranked.find((r) => r.personId === "none")).toBeUndefined();

    const capped = rankCandidates(spec, candidates, 1);
    expect(capped).toHaveLength(1);
    expect(capped[0].personId).toBe("strong");
  });
});
