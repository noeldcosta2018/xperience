import type { AuditAction } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export async function listEntitiesFull() {
  return prisma.qFEntity.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { users: true } } },
  });
}

export async function listUsers(viewer?: { roleName: string; qfEntityId: string }) {
  // An entity admin manages only its own entity's users; super admin sees all.
  const where =
    viewer && viewer.roleName !== "SUPER_ADMIN" ? { qfEntityId: viewer.qfEntityId } : {};
  return prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      lastLoginAt: true,
      qfEntity: { select: { id: true, name: true } },
      role: { select: { id: true, name: true } },
    },
  });
}

export async function listRolesWithCounts() {
  return prisma.role.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { users: true } } },
  });
}

export async function listExpertise() {
  return prisma.expertise.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { people: true } } },
  });
}

export async function listMappingStatuses() {
  return prisma.mappingStatus.findMany({ orderBy: { order: "asc" } });
}

export async function listGrants() {
  return prisma.accessGrant.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
}

// Audit review. ENTITY_ADMIN is scoped to its own entity via qfEntityId.
export async function listAudit(opts: {
  qfEntityId?: string;
  action?: AuditAction;
  limit?: number;
}) {
  const rows = await prisma.auditLog.findMany({
    where: {
      ...(opts.qfEntityId ? { qfEntityId: opts.qfEntityId } : {}),
      ...(opts.action ? { action: opts.action } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: opts.limit ?? 100,
  });

  // userId is a scalar reference; resolve names in one lookup.
  const userIds = [...new Set(rows.map((r) => r.userId))];
  const users = userIds.length
    ? await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, email: true },
      })
    : [];
  const emailById = new Map(users.map((u) => [u.id, u.email]));
  return rows.map((r) => ({ ...r, userEmail: emailById.get(r.userId) ?? r.userId }));
}
