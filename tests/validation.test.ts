import { describe, it, expect } from "vitest";
import { scorePerson, COMPLETENESS_DIMENSIONS, type ScorablePerson } from "@/lib/validation/score";

const FULL: ScorablePerson = {
  primaryEmail: "ada@qf.test",
  phone: "+974 5000 0000",
  bio: "Computing pioneer.",
  linkedinUrl: "https://linkedin.com/in/ada",
  country: "Qatar",
  hasCurrentAffiliation: true,
  hasExpertise: true,
};

const EMPTY: ScorablePerson = {
  primaryEmail: null,
  phone: null,
  bio: null,
  linkedinUrl: null,
  country: null,
  hasCurrentAffiliation: false,
  hasExpertise: false,
};

describe("scorePerson", () => {
  it("scores a fully populated profile at 100 with nothing missing", () => {
    const r = scorePerson(FULL);
    expect(r.score).toBe(100);
    expect(r.missing).toEqual([]);
    expect(r.filled).toBe(r.total);
  });

  it("scores an empty profile at 0 with every dimension missing", () => {
    const r = scorePerson(EMPTY);
    expect(r.score).toBe(0);
    expect(r.filled).toBe(0);
    expect(r.missing).toEqual(COMPLETENESS_DIMENSIONS);
  });

  it("computes a partial score and lists exactly the absent dimensions", () => {
    const r = scorePerson({ ...EMPTY, primaryEmail: "x@qf.test", hasExpertise: true });
    // 2 of 7 dimensions present
    expect(r.filled).toBe(2);
    expect(r.score).toBe(Math.round((2 / 7) * 100));
    expect(r.missing).toContain("phone");
    expect(r.missing).toContain("affiliation");
    expect(r.missing).not.toContain("email");
    expect(r.missing).not.toContain("expertise");
  });

  it("treats a blank/whitespace bio as missing", () => {
    const r = scorePerson({ ...FULL, bio: "   " });
    expect(r.missing).toContain("bio");
    expect(r.score).toBeLessThan(100);
  });
});
