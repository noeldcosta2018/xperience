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

// Link an expert to a QF entity: that entity can now see the expert. Managed by
// the owner entity admin or a super admin (same bar as grants). Idempotent.
export async function linkPersonEntity(personId: string, formData: FormData) {
  const ctx = await requireSession();
  await assertCanManageGrants(ctx, "PERSON", personId);

  const entityId = String(formData.get("entityId") ?? "");
  if (!entityId) return;

  await prisma.personEntity.upsert({
    where: { personId_entityId: { personId, entityId } },
    update: {},
    create: { personId, entityId },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "PersonEntity",
    resourceId: personId,
    after: toJsonSafe({ personId, entityId, linked: true }),
  });
  revalidatePath(`/people/${personId}`);
}

// Unlink an expert from an entity: that entity can no longer see the expert.
export async function unlinkPersonEntity(personId: string, entityId: string) {
  const ctx = await requireSession();
  await assertCanManageGrants(ctx, "PERSON", personId);

  await prisma.personEntity.deleteMany({ where: { personId, entityId } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE",
    resourceType: "PersonEntity",
    resourceId: personId,
    before: toJsonSafe({ personId, entityId, linked: false }),
  });
  revalidatePath(`/people/${personId}`);
}
