import { describe, it, expect } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { verifyCredentials } from "@/lib/auth/credentials";
import { hashPassword } from "@/lib/auth/password";

type FakeUser = {
  id: string;
  email: string;
  name: string;
  qfEntityId: string;
  roleId: string;
  status: "ACTIVE" | "SUSPENDED";
  passwordHash: string | null;
};

function dbWith(user: FakeUser | null): Pick<PrismaClient, "user"> {
  return {
    user: { findUnique: async () => user },
  } as unknown as Pick<PrismaClient, "user">;
}

async function activeUser(overrides: Partial<FakeUser> = {}): Promise<FakeUser> {
  return {
    id: "u1",
    email: "admin.wise@qf.test",
    name: "WISE Admin",
    qfEntityId: "ent-wise",
    roleId: "role-admin",
    status: "ACTIVE",
    passwordHash: await hashPassword("Passw0rd!"),
    ...overrides,
  };
}

describe("verifyCredentials", () => {
  it("returns the user claims for valid credentials", async () => {
    const user = await activeUser();
    const result = await verifyCredentials(dbWith(user), user.email, "Passw0rd!");
    expect(result).toEqual({
      id: "u1",
      email: "admin.wise@qf.test",
      name: "WISE Admin",
      qfEntityId: "ent-wise",
      roleId: "role-admin",
    });
  });

  it("rejects a wrong password", async () => {
    const user = await activeUser();
    expect(await verifyCredentials(dbWith(user), user.email, "nope")).toBeNull();
  });

  it("rejects an unknown user", async () => {
    expect(await verifyCredentials(dbWith(null), "ghost@qf.test", "x")).toBeNull();
  });

  it("rejects a suspended user", async () => {
    const user = await activeUser({ status: "SUSPENDED" });
    expect(await verifyCredentials(dbWith(user), user.email, "Passw0rd!")).toBeNull();
  });

  it("rejects a user with no password set (e.g. future SSO)", async () => {
    const user = await activeUser({ passwordHash: null });
    expect(await verifyCredentials(dbWith(user), user.email, "Passw0rd!")).toBeNull();
  });
});
