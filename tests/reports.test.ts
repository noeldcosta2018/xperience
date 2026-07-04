import { describe, it, expect } from "vitest";
import { toCsv } from "@/lib/reports/format";

describe("toCsv", () => {
  it("joins headers and rows with CRLF and a UTF-8 BOM", () => {
    const csv = toCsv(["Name", "Count"], [["Ada", 3]]);
    expect(csv.startsWith("﻿")).toBe(true);
    const body = csv.slice(1);
    expect(body).toBe("Name,Count\r\nAda,3");
  });

  it("quotes values containing commas, quotes or newlines and doubles quotes", () => {
    const csv = toCsv(["A", "B"], [["x, y", 'he said "hi"'], ["line1\nline2", null]]);
    const body = csv.slice(1);
    expect(body).toBe('A,B\r\n"x, y","he said ""hi"""\r\n"line1\nline2",');
  });

  it("renders null and empty as blank fields", () => {
    const csv = toCsv(["A", "B"], [[null, ""]]);
    expect(csv.slice(1)).toBe("A,B\r\n,");
  });
});
