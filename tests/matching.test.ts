import { describe, it, expect } from "vitest";
import {
  HeuristicMatchEngine,
  type CandidateSignal,
  type PositionSignal,
} from "@/lib/matching/engine";

const engine = new HeuristicMatchEngine();

const position: PositionSignal = {
  title: "Advisory Seat",
  type: "ADVISORY",
  description: "Guides our climate strategy",
  criteria: "Deep climate policy and renewable energy expertise",
};

function candidate(overrides: Partial<CandidateSignal>): CandidateSignal {
  return {
    personId: "p",
    fullName: "Someone",
    expertise: [],
    tags: [],
    region: null,
    bio: null,
    hasQfInvolvement: false,
    ...overrides,
  };
}

describe("HeuristicMatchEngine", () => {
  it("ranks a stronger keyword match above a weaker one and drops zero-overlap", () => {
    const strong = candidate({
      personId: "strong",
      fullName: "Strong",
      expertise: ["Climate Policy", "Renewable Energy"],
    });
    const weak = candidate({ personId: "weak", fullName: "Weak", expertise: ["Climate Science"] });
    const none = candidate({ personId: "none", fullName: "None", expertise: ["Banking"] });

    const out = engine.suggest(position, [none, weak, strong], 5);
    expect(out.map((s) => s.personId)).toEqual(["strong", "weak"]); // none dropped (score 0)
    expect(out[0].score).toBeGreaterThan(out[1].score);
    expect(out[0].rationale).toContain("climate");
  });

  it("QF involvement breaks a tie in favor of the involved candidate", () => {
    const a = candidate({ personId: "a", fullName: "A", expertise: ["Climate Policy"] });
    const b = candidate({
      personId: "b",
      fullName: "B",
      expertise: ["Climate Policy"],
      hasQfInvolvement: true,
    });
    const out = engine.suggest(position, [a, b], 5);
    expect(out[0].personId).toBe("b");
    expect(out[0].rationale).toContain("QF");
  });

  it("is deterministic and respects topN", () => {
    const cands = ["Climate Policy", "Climate Data", "Climate Finance", "Climate Law"].map((e, i) =>
      candidate({ personId: `c${i}`, fullName: `C${i}`, expertise: [e] }),
    );
    const a = engine.suggest(position, cands, 2);
    const b = engine.suggest(position, cands, 2);
    expect(a).toEqual(b);
    expect(a).toHaveLength(2);
  });
});
