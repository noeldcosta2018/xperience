import { describe, it, expect } from "vitest";
import { buildCandidateSignals, type PersonForMatch } from "@/lib/matching/signal";
import { HeuristicMatchEngine, type PositionSignal } from "@/lib/matching/engine";

const person: PersonForMatch = {
  id: "p1",
  fullName: "P",
  region: "MENA",
  bio: "climate policy",
  expertise: [{ expertise: { name: "Climate Policy" } }],
};

describe("buildCandidateSignals — protected-attribute exclusion", () => {
  it("drops Demographic-category tags but keeps others", () => {
    const sigs = buildCandidateSignals(
      [person],
      [
        { subjectId: "p1", name: "Women in Tech", category: "Theme" },
        { subjectId: "p1", name: "Youth", category: "Demographic" },
      ],
      new Set(),
    );
    expect(sigs[0].tags).toEqual(["Women in Tech"]);
    expect(sigs[0].tags).not.toContain("Youth");
  });

  it("FAIRNESS: a demographic tag does not change the match score", () => {
    const engine = new HeuristicMatchEngine();
    // 'youth' is IN the criteria — if the demographic tag leaked into the signal
    // it would match and raise the score. It must not.
    const pos: PositionSignal = {
      title: "Seat",
      type: "ADVISORY",
      description: null,
      criteria: "climate policy youth",
    };
    const without = buildCandidateSignals([person], [], new Set());
    const withDemographic = buildCandidateSignals(
      [person],
      [{ subjectId: "p1", name: "Youth", category: "Demographic" }],
      new Set(),
    );
    const scoreWithout = engine.suggest(pos, without, 5)[0].score;
    const scoreWith = engine.suggest(pos, withDemographic, 5)[0].score;
    expect(scoreWith).toBe(scoreWithout);
  });

  it("reflects QF involvement from the provided set", () => {
    const sigs = buildCandidateSignals([person], [], new Set(["p1"]));
    expect(sigs[0].hasQfInvolvement).toBe(true);
  });
});
