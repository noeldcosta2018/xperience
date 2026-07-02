import { describe, it, expect } from "vitest";
import { canRegisterPositions } from "@/lib/access/can";
import {
  defaultMappingStatusId,
  groupMappingsByStatus,
  type StatusLike,
} from "@/lib/succession/status";

const STATUSES: StatusLike[] = [
  { id: "s1", name: "Shortlisted", order: 1, isTerminal: false },
  { id: "s2", name: "Nominated", order: 2, isTerminal: false },
  { id: "s5", name: "Declined", order: 5, isTerminal: true },
];

describe("canRegisterPositions", () => {
  it("allows super and entity admins only", () => {
    expect(canRegisterPositions("SUPER_ADMIN")).toBe(true);
    expect(canRegisterPositions("ENTITY_ADMIN")).toBe(true);
    expect(canRegisterPositions("EDITOR")).toBe(false);
    expect(canRegisterPositions("VIEWER")).toBe(false);
  });
});

describe("mapping status helpers", () => {
  it("defaults a new mapping to the first non-terminal status by order", () => {
    expect(defaultMappingStatusId(STATUSES)).toBe("s1");
    // unordered input still resolves by order, not array position
    expect(defaultMappingStatusId([STATUSES[2], STATUSES[1], STATUSES[0]])).toBe("s1");
  });

  it("groups mappings under each status in order", () => {
    const mappings = [
      { id: "m1", statusId: "s1" },
      { id: "m2", statusId: "s2" },
      { id: "m3", statusId: "s1" },
    ];
    const grouped = groupMappingsByStatus(mappings, STATUSES);
    expect(grouped.map((g) => g.status.id)).toEqual(["s1", "s2", "s5"]);
    expect(grouped[0].mappings.map((m) => m.id)).toEqual(["m1", "m3"]);
    expect(grouped[1].mappings.map((m) => m.id)).toEqual(["m2"]);
    expect(grouped[2].mappings).toEqual([]);
  });
});
