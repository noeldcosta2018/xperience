import { describe, it, expect } from "vitest";
import { buildPersonTimelines } from "@/lib/directory/timelines";

describe("person timelines stay separate", () => {
  it("keeps affiliations and interactions as two distinct lists (never merged)", () => {
    const affiliations = [{ kind: "affiliation", id: "a1" }];
    const interactions = [{ kind: "interaction", id: "i1" }, { kind: "interaction", id: "i2" }];
    const result = buildPersonTimelines(affiliations, interactions);

    expect(result.affiliations).toHaveLength(1);
    expect(result.interactions).toHaveLength(2);
    // The two histories are separate — no combined feed field exists.
    expect(result).not.toHaveProperty("merged");
    expect(result.affiliations).not.toBe(result.interactions);
    expect(result.affiliations.every((x) => x.kind === "affiliation")).toBe(true);
    expect(result.interactions.every((x) => x.kind === "interaction")).toBe(true);
  });
});
