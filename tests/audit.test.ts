import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the Prisma singleton so writeAudit can be tested without a DB.
// vi.hoisted lets the mock factory reference `create` (vi.mock is hoisted).
const { create } = vi.hoisted(() => ({ create: vi.fn(async (args: unknown) => args) }));
vi.mock("@/lib/db/prisma", () => ({
  prisma: { auditLog: { create } },
}));

import { buildAuditData, writeAudit } from "@/lib/audit";

const input = {
  userId: "u1",
  qfEntityId: "ent-wise",
  action: "UPDATE" as const,
  resourceType: "User",
  resourceId: "u1",
  after: { event: "login" },
};

describe("audit", () => {
  beforeEach(() => create.mockClear());

  it("buildAuditData maps input to the row shape and drops null before/after", () => {
    expect(buildAuditData({ ...input, before: null })).toEqual({
      userId: "u1",
      qfEntityId: "ent-wise",
      action: "UPDATE",
      resourceType: "User",
      resourceId: "u1",
      before: undefined,
      after: { event: "login" },
    });
  });

  it("writeAudit calls prisma.auditLog.create with the built data", async () => {
    await writeAudit(input);
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith({ data: buildAuditData(input) });
  });
});
