import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export type SessionContext = {
  userId: string;
  email: string;
  qfEntityId: string;
  roleId: string;
  roleName: string;
};

// Resolve the current user plus their role NAME (the session only carries
// roleId). Returns null when unauthenticated.
export async function getSessionContext(): Promise<SessionContext | null> {
  const session = await auth();
  if (!session?.user) return null;
  const role = await prisma.role.findUnique({ where: { id: session.user.roleId } });
  return {
    userId: session.user.id,
    email: session.user.email ?? "",
    qfEntityId: session.user.qfEntityId,
    roleId: session.user.roleId,
    roleName: role?.name ?? "VIEWER",
  };
}

export async function requireSession(): Promise<SessionContext> {
  const ctx = await getSessionContext();
  if (!ctx) throw new Error("Unauthorized");
  return ctx;
}
