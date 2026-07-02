"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PositionStatus, PositionType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession, type SessionContext } from "@/lib/auth/session";
import { canRegisterPositions } from "@/lib/access/can";
import { writeAudit, toJsonSafe } from "@/lib/audit";
import { defaultMappingStatusId } from "./status";

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}
function optStr(fd: FormData, key: string): string | null {
  const s = str(fd, key);
  return s === "" ? null : s;
}

function assertCanCreatePosition(ctx: SessionContext) {
  if (!canRegisterPositions(ctx.roleName)) throw new Error("Forbidden");
}

// SUPER_ADMIN manages any position; ENTITY_ADMIN only its own entity's.
async function assertCanManagePosition(ctx: SessionContext, positionId: string) {
  if (ctx.roleName === "SUPER_ADMIN") return;
  if (ctx.roleName !== "ENTITY_ADMIN") throw new Error("Forbidden");
  const pos = await prisma.position.findUnique({
    where: { id: positionId },
    select: { qfEntityId: true },
  });
  if (!pos || pos.qfEntityId !== ctx.qfEntityId) throw new Error("Forbidden");
}

export async function createPosition(formData: FormData) {
  const ctx = await requireSession();
  assertCanCreatePosition(ctx);

  const position = await prisma.position.create({
    data: {
      qfEntityId: ctx.qfEntityId,
      title: str(formData, "title"),
      type: (str(formData, "type") || "OTHER") as PositionType,
      description: optStr(formData, "description"),
      criteria: optStr(formData, "criteria"),
      status: (str(formData, "status") || "OPEN") as PositionStatus,
      createdById: ctx.userId,
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Position",
    resourceId: position.id,
    after: toJsonSafe(position),
  });
  revalidatePath("/positions");
  redirect(`/positions/${position.id}`);
}

export async function updatePosition(id: string, formData: FormData) {
  const ctx = await requireSession();
  await assertCanManagePosition(ctx, id);

  const before = await prisma.position.findUnique({ where: { id } });
  const position = await prisma.position.update({
    where: { id },
    data: {
      title: str(formData, "title"),
      type: (str(formData, "type") || "OTHER") as PositionType,
      description: optStr(formData, "description"),
      criteria: optStr(formData, "criteria"),
      status: (str(formData, "status") || "OPEN") as PositionStatus,
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Position",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(position),
  });
  revalidatePath(`/positions/${id}`);
  revalidatePath("/positions");
  redirect(`/positions/${id}`);
}

// Map a directory candidate to a position (human-in-the-loop). Several per
// position; a person can sit on multiple positions at different statuses.
export async function mapCandidate(positionId: string, personId: string) {
  const ctx = await requireSession();
  await assertCanManagePosition(ctx, positionId);

  const existing = await prisma.positionMapping.findFirst({
    where: { positionId, personId },
  });
  if (existing) return;

  const statuses = await prisma.mappingStatus.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });
  const statusId = defaultMappingStatusId(statuses);
  if (!statusId) throw new Error("No mapping statuses configured");

  const mapping = await prisma.positionMapping.create({
    data: { positionId, personId, statusId, mappedById: ctx.userId },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "MAP",
    resourceType: "PositionMapping",
    resourceId: mapping.id,
    after: toJsonSafe(mapping),
  });
  revalidatePath(`/positions/${positionId}`);
}

export async function setMappingStatus(mappingId: string, formData: FormData) {
  const ctx = await requireSession();
  const before = await prisma.positionMapping.findUnique({ where: { id: mappingId } });
  if (!before) throw new Error("Not found");
  await assertCanManagePosition(ctx, before.positionId);

  const statusId = str(formData, "statusId");
  if (!statusId) return;

  const mapping = await prisma.positionMapping.update({
    where: { id: mappingId },
    data: { statusId },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "STATUS_CHANGE",
    resourceType: "PositionMapping",
    resourceId: mappingId,
    before: toJsonSafe(before),
    after: toJsonSafe(mapping),
  });
  revalidatePath(`/positions/${before.positionId}`);
}

export async function removeMapping(mappingId: string) {
  const ctx = await requireSession();
  const before = await prisma.positionMapping.findUnique({ where: { id: mappingId } });
  if (!before) return;
  await assertCanManagePosition(ctx, before.positionId);

  await prisma.positionMapping.delete({ where: { id: mappingId } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE",
    resourceType: "PositionMapping",
    resourceId: mappingId,
    before: toJsonSafe(before),
  });
  revalidatePath(`/positions/${before.positionId}`);
}
