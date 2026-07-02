"use server";

import { revalidatePath } from "next/cache";
import type { AccessLevel, AccessResourceType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { assertCanManageGrants } from "./guard";
import { writeAudit, toJsonSafe } from "@/lib/audit";

function resourcePath(resourceType: AccessResourceType, resourceId: string): string {
  return resourceType === "PERSON"
    ? `/people/${resourceId}`
    : `/organizations/${resourceId}`;
}

// Grant a QF entity a VIEW/EDIT/FULL level on a profile. Entity-level grants only
// in v1. Idempotent per (resource, entity) — updates the level if one exists.
export async function createGrant(
  resourceType: AccessResourceType,
  resourceId: string,
  formData: FormData,
) {
  const ctx = await requireSession();
  await assertCanManageGrants(ctx, resourceType, resourceId);

  const subjectEntityId = String(formData.get("subjectEntityId") ?? "");
  const level = String(formData.get("level") ?? "VIEW") as AccessLevel;
  if (!subjectEntityId) return;

  const existing = await prisma.accessGrant.findFirst({
    where: { resourceType, resourceId, subjectType: "ENTITY", subjectId: subjectEntityId },
  });
  const grant = existing
    ? await prisma.accessGrant.update({ where: { id: existing.id }, data: { level } })
    : await prisma.accessGrant.create({
        data: {
          resourceType,
          resourceId,
          subjectType: "ENTITY",
          subjectId: subjectEntityId,
          level,
          grantedById: ctx.userId,
        },
      });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "GRANT",
    resourceType: "AccessGrant",
    resourceId: grant.id,
    after: toJsonSafe(grant),
  });
  revalidatePath(resourcePath(resourceType, resourceId));
}

export async function revokeGrant(grantId: string) {
  const ctx = await requireSession();
  const existing = await prisma.accessGrant.findUnique({ where: { id: grantId } });
  if (!existing) return;
  await assertCanManageGrants(ctx, existing.resourceType, existing.resourceId);

  await prisma.accessGrant.delete({ where: { id: grantId } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE", // revoke — distinct from GRANT for audit review
    resourceType: "AccessGrant",
    resourceId: grantId,
    before: toJsonSafe(existing),
  });
  revalidatePath(resourcePath(existing.resourceType, existing.resourceId));
}
