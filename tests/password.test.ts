import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

describe("password hashing", () => {
  it("verifies a correct password against its hash", async () => {
    const hash = await hashPassword("Passw0rd!");
    expect(hash).not.toBe("Passw0rd!");
    expect(await verifyPassword("Passw0rd!", hash)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    const hash = await hashPassword("Passw0rd!");
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });
});
