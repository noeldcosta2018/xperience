import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export type SessionContext = {
  userId: string;
  email: string;
  qfEntityId: string;
  entityName: string;
  entityIsMain: boolean; // true only for the Qatar Foundation parent entity
  roleId: string;
  roleName: string;
};

// Resolve the current user plus their role NAME (the session only carries
// roleId) and their entity name + main flag. Returns null when unauthenticated.
export async function getSessionContext(): Promise<SessionContext | null> {
  const session = await auth();
  if (!session?.user) return null;
  const [role, entity] = await Promise.all([
    prisma.role.findUnique({ where: { id: session.user.roleId } }),
    prisma.qFEntity.findUnique({
      where: { id: session.user.qfEntityId },
      select: { name: true, isMain: true },
    }),
  ]);
  return {
    userId: session.user.id,
    email: session.user.email ?? "",
    qfEntityId: session.user.qfEntityId,
    entityName: entity?.name ?? "",
    entityIsMain: entity?.isMain ?? false,
    roleId: session.user.roleId,
    roleName: role?.name ?? "VIEWER",
  };
}

export async function requireSession(): Promise<SessionContext> {
  const ctx = await getSessionContext();
  if (!ctx) throw new Error("Unauthorized");
  return ctx;
}

// Page guard for Qatar Foundation (super admin) only surfaces. Redirects any
// other user away. Global admin config (entities, roles, taxonomies,
// integrations, settings, reports, requests) is managed by QF alone.
export async function requireSuperAdmin(): Promise<SessionContext> {
  const { redirect } = await import("next/navigation");
  const ctx = await getSessionContext();
  if (!ctx || ctx.roleName !== "SUPER_ADMIN") redirect("/directory");
  return ctx!;
}
