import type { AuditAction, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

// Every mutation in the app writes one AuditLog row. Government-sensitive data
// needs a trail of who did what, when, and what changed.
export type AuditInput = {
  userId: string;
  qfEntityId: string;
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  before?: Prisma.InputJsonValue | null;
  after?: Prisma.InputJsonValue | null;
};

// Pure builder — unit-testable without a DB.
export function buildAuditData(input: AuditInput) {
  return {
    userId: input.userId,
    qfEntityId: input.qfEntityId,
    action: input.action,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    before: input.before ?? undefined,
    after: input.after ?? undefined,
  };
}

export async function writeAudit(input: AuditInput) {
  return prisma.auditLog.create({ data: buildAuditData(input) });
}
