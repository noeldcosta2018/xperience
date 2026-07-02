import { describe, it, expect } from "vitest";
import {
  parseSearchParams,
  hasActiveFilters,
  hasTextQuery,
  hasPeopleOnlyFilters,
  toQueryString,
  type SearchFilters,
} from "@/lib/search/params";

describe("parseSearchParams", () => {
  it("defaults to an empty all-scope filter", () => {
    const f = parseSearchParams({});
    expect(f.scope).toBe("all");
    expect(f.q).toBe("");
    expect(f.expertiseIds).toEqual([]);
    expect(f.locationType).toBeNull();
    expect(hasActiveFilters(f)).toBe(false);
    expect(hasTextQuery(f)).toBe(false);
  });

  it("coerces invalid scope/locationType to safe defaults", () => {
    const f = parseSearchParams({ scope: "bogus", locationType: "NOPE" });
    expect(f.scope).toBe("all");
    expect(f.locationType).toBeNull();
  });

  it("reads arrays and single values, trims text, parses booleans", () => {
    const f = parseSearchParams({
      q: "  climate  ",
      scope: "people",
      expertise: ["e1", "e2"],
      region: "MENA",
      locationType: "INTERNATIONAL",
      orgType: "UNIVERSITY",
      tag: ["t1"],
      current: "1",
      qf: "1",
    });
    expect(f.q).toBe("climate");
    expect(f.scope).toBe("people");
    expect(f.expertiseIds).toEqual(["e1", "e2"]);
    expect(f.region).toBe("MENA");
    expect(f.locationType).toBe("INTERNATIONAL");
    expect(f.orgTypes).toEqual(["UNIVERSITY"]);
    expect(f.tagIds).toEqual(["t1"]);
    expect(f.currentAffiliation).toBe(true);
    expect(f.qfInvolvement).toBe(true);
    expect(hasActiveFilters(f)).toBe(true);
    expect(hasPeopleOnlyFilters(f)).toBe(true);
  });

  it("round-trips through toQueryString and back", () => {
    const f: SearchFilters = {
      q: "climate policy",
      scope: "people",
      expertiseIds: ["e1"],
      region: "MENA",
      locationType: "LOCAL",
      orgTypes: [],
      tagIds: ["t1", "t2"],
      categoryIds: [],
      currentAffiliation: true,
      qfInvolvement: false,
    };
    const back = parseSearchParams(
      Object.fromEntries(new URLSearchParams(toQueryString(f))),
    );
    // Single-value params round-trip exactly; multi-value tags collapse to first
    // via Object.fromEntries, so compare the stable subset.
    expect(back.q).toBe(f.q);
    expect(back.scope).toBe(f.scope);
    expect(back.region).toBe(f.region);
    expect(back.locationType).toBe(f.locationType);
    expect(back.currentAffiliation).toBe(true);
    expect(back.qfInvolvement).toBe(false);
  });

  it("hasPeopleOnlyFilters is false without expertise/current-affiliation", () => {
    expect(hasPeopleOnlyFilters(parseSearchParams({ region: "MENA" }))).toBe(false);
  });

  it("parses category filter ids and counts them as active", () => {
    const f = parseSearchParams({ category: ["c1", "c2"] });
    expect(f.categoryIds).toEqual(["c1", "c2"]);
    expect(hasActiveFilters(f)).toBe(true);
    expect(toQueryString(f)).toContain("category=c1");
  });
});
