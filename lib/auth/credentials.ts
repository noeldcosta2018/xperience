import type { PrismaClient } from "@prisma/client";
import { verifyPassword } from "./password";

export type AuthedUser = {
  id: string;
  email: string;
  name: string;
  qfEntityId: string;
  roleId: string;
};

// Core credential check, decoupled from Auth.js so it is unit-testable with a
// mocked db. Returns the authenticated user or null. Does not mutate.
export async function verifyCredentials(
  db: Pick<PrismaClient, "user">,
  email: string,
  password: string,
): Promise<AuthedUser | null> {
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.status !== "ACTIVE" || !user.passwordHash) return null;

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    qfEntityId: user.qfEntityId,
    roleId: user.roleId,
  };
}
