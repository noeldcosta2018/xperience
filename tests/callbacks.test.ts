import { describe, it, expect } from "vitest";
import type { Session } from "next-auth";
import type { JWT } from "next-auth/jwt";
import { applyTokenToSession, applyUserToToken } from "@/lib/auth/callbacks";

describe("auth callbacks", () => {
  it("copies user claims onto the token on sign-in", () => {
    const token = {} as JWT;
    const out = applyUserToToken(token, {
      id: "u1",
      qfEntityId: "ent-wise",
      roleId: "role-admin",
    });
    expect(out).toMatchObject({
      userId: "u1",
      qfEntityId: "ent-wise",
      roleId: "role-admin",
    });
  });

  it("leaves the token untouched when no user (subsequent requests)", () => {
    const token = { userId: "u1", qfEntityId: "ent-wise", roleId: "role-admin" } as JWT;
    expect(applyUserToToken(token, undefined)).toEqual(token);
  });

  it("exposes token claims on the session", () => {
    const session = { user: { email: "a@b.c" } } as Session;
    const token = { userId: "u1", qfEntityId: "ent-wise", roleId: "role-admin" } as JWT;
    const out = applyTokenToSession(session, token);
    expect(out.user.id).toBe("u1");
    expect(out.user.qfEntityId).toBe("ent-wise");
    expect(out.user.roleId).toBe("role-admin");
  });
});
