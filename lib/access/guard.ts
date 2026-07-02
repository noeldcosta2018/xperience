import type { AccessResourceType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { SessionContext } from "@/lib/auth/session";
import {
  canContribute,
  canEditProfile,
  canManageGrants,
  resolveResourceLevel,
  type AccessLevel,
  type ResourceAccess,
} from "./policy";

async function loadResourceAccess(
  resourceType: AccessResourceType,
  resourceId: string,
): Promise<ResourceAccess> {
  const owner =
    resourceType === "PERSON"
      ? await prisma.person.findUnique({
          where: { id: resourceId },
          select: { ownerEntityId: true },
        })
      : await prisma.organization.findUnique({
          where: { id: resourceId },
          select: { ownerEntityId: true },
        });

  const grants = await prisma.accessGrant.findMany({
    where: { resourceType, resourceId },
    select: { subjectType: true, subjectId: true, level: true },
  });

  return { ownerEntityId: owner?.ownerEntityId ?? null, grants };
}

export async function getResourceLevel(
  ctx: SessionContext,
  resourceType: AccessResourceType,
  resourceId: string,
): Promise<AccessLevel> {
  const resource = await loadResourceAccess(resourceType, resourceId);
  return resolveResourceLevel(
    { roleName: ctx.roleName, userEntityId: ctx.qfEntityId, userId: ctx.userId },
    resource,
  );
}

export async function assertCanEdit(
  ctx: SessionContext,
  resourceType: AccessResourceType,
  resourceId: string,
): Promise<AccessLevel> {
  const level = await getResourceLevel(ctx, resourceType, resourceId);
  if (!canEditProfile(ctx.roleName, level)) throw new Error("Forbidden");
  return level;
}

export async function assertCanContribute(
  ctx: SessionContext,
  resourceType: AccessResourceType,
  resourceId: string,
): Promise<AccessLevel> {
  const level = await getResourceLevel(ctx, resourceType, resourceId);
  if (!canContribute(ctx.roleName, level)) throw new Error("Forbidden");
  return level;
}

export async function assertCanManageGrants(
  ctx: SessionContext,
  resourceType: AccessResourceType,
  resourceId: string,
): Promise<AccessLevel> {
  const level = await getResourceLevel(ctx, resourceType, resourceId);
  if (!canManageGrants(ctx.roleName, level)) throw new Error("Forbidden");
  return level;
}
