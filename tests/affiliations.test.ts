import { describe, it, expect } from "vitest";
import {
  deriveIsCurrent,
  closeAffiliationData,
  sortAffiliationsNewestFirst,
} from "@/lib/directory/affiliations";

describe("affiliation helpers", () => {
  it("a null/empty end date means current", () => {
    expect(deriveIsCurrent(null)).toBe(true);
    expect(deriveIsCurrent(undefined)).toBe(true);
    expect(deriveIsCurrent("")).toBe(true);
    expect(deriveIsCurrent(new Date())).toBe(false);
    expect(deriveIsCurrent("2022-01-01")).toBe(false);
  });

  it("closing sets an end date and flips isCurrent off", () => {
    const d = new Date("2023-06-30");
    expect(closeAffiliationData(d)).toEqual({ endDate: d, isCurrent: false });
  });

  it("sorts current first, then newest start date", () => {
    const rows = [
      { id: "a", startDate: new Date("2018-01-01"), isCurrent: false },
      { id: "b", startDate: new Date("2020-01-01"), isCurrent: true },
      { id: "c", startDate: new Date("2015-01-01"), isCurrent: false },
    ];
    expect(sortAffiliationsNewestFirst(rows).map((r) => r.id)).toEqual(["b", "a", "c"]);
  });
});
