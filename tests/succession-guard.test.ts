import { describe, it, expect, vi, beforeEach } from "vitest";
import type { SessionContext } from "@/lib/auth/session";

// Mock the Prisma singleton so the position-ownership check is unit-testable.
const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock("@/lib/db/prisma", () => ({ prisma: { position: { findUnique } } }));

import { assertCanManagePosition } from "@/lib/succession/guard";

function ctx(roleName: string, qfEntityId = "ent-rnd"): SessionContext {
  return {
    userId: "u1",
    email: "u@qf.test",
    qfEntityId,
    entityName: "Test",
    entityIsMain: false,
    roleId: "r",
    roleName,
  };
}

describe("assertCanManagePosition", () => {
  beforeEach(() => findUnique.mockReset());

  it("super admin manages any position (no ownership lookup)", async () => {
    await expect(assertCanManagePosition(ctx("SUPER_ADMIN"), "pos1")).resolves.toBeUndefined();
    expect(findUnique).not.toHaveBeenCalled();
  });

  it("entity admin manages its OWN entity's position", async () => {
    findUnique.mockResolvedValue({ qfEntityId: "ent-rnd" });
    await expect(
      assertCanManagePosition(ctx("ENTITY_ADMIN", "ent-rnd"), "pos1"),
    ).resolves.toBeUndefined();
  });

  it("entity admin CANNOT manage another entity's position", async () => {
    findUnique.mockResolvedValue({ qfEntityId: "ent-wise" });
    await expect(
      assertCanManagePosition(ctx("ENTITY_ADMIN", "ent-rnd"), "pos1"),
    ).rejects.toThrow("Forbidden");
  });

  it("editors and viewers cannot manage positions", async () => {
    await expect(assertCanManagePosition(ctx("EDITOR"), "pos1")).rejects.toThrow("Forbidden");
    await expect(assertCanManagePosition(ctx("VIEWER"), "pos1")).rejects.toThrow("Forbidden");
  });
});
