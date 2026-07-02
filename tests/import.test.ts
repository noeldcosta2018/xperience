import { describe, it, expect } from "vitest";
import { parseSpreadsheet } from "@/lib/import/parse";
import {
  applyMapping,
  bestMatch,
  defaultResolution,
  validateRow,
  type ExistingPerson,
} from "@/lib/import/mapping";

describe("parseSpreadsheet (CSV)", () => {
  it("parses headers and rows, skipping blank lines", async () => {
    const csv = "Name,Email\nDr Ada Lovelace,ada@qf.test\nGrace Hopper,grace@qf.test\n\n";
    const { headers, rows } = await parseSpreadsheet(Buffer.from(csv), "collab.csv");
    expect(headers).toEqual(["Name", "Email"]);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual({ Name: "Dr Ada Lovelace", Email: "ada@qf.test" });
  });
});

describe("mapping + validation + dedupe", () => {
  it("applies a column mapping to a raw row", () => {
    const mapped = applyMapping(
      { Name: "Ada Lovelace", Email: "ada@qf.test", Blank: "" },
      { fullName: "Name", primaryEmail: "Email", phone: "Blank" },
    );
    expect(mapped).toEqual({ fullName: "Ada Lovelace", primaryEmail: "ada@qf.test" });
  });

  it("flags missing name and bad email", () => {
    expect(validateRow({ fullName: "" })).toBe("Missing full name");
    expect(validateRow({ fullName: "A", primaryEmail: "nope" })).toBe("Invalid email");
    expect(validateRow({ fullName: "A", primaryEmail: "a@b.co" })).toBeNull();
  });

  const existing: ExistingPerson[] = [
    { id: "p1", fullName: "Ada Lovelace", primaryEmail: "ada@qf.test" },
    { id: "p2", fullName: "Grace Hopper", primaryEmail: null },
  ];

  it("matches by email strongest, then name", () => {
    expect(bestMatch({ fullName: "X", primaryEmail: "ada@qf.test" }, existing)).toEqual({
      id: "p1",
      confidence: 0.95,
    });
    expect(bestMatch({ fullName: "grace hopper" }, existing)).toEqual({
      id: "p2",
      confidence: 0.8,
    });
    expect(bestMatch({ fullName: "Nobody" }, existing)).toBeNull();
  });

  it("defaults resolution: invalid → SKIP, strong match → LINK, else CREATE_NEW", () => {
    expect(defaultResolution("Missing full name", null)).toBe("SKIP");
    expect(defaultResolution(null, { confidence: 0.95 })).toBe("LINK");
    expect(defaultResolution(null, null)).toBe("CREATE_NEW");
  });
});
