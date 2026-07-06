"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireSession, type SessionContext } from "@/lib/auth/session";
import { writeAudit, toJsonSafe } from "@/lib/audit";

// An entity requests access to an expert from the catalog. No-op if the expert
// is already linked to the entity or a request is already pending.
export async function requestExpert(personId: string, formData: FormData) {
  const ctx = await requireSession();
  const entityId = ctx.qfEntityId;
  const [linked, pending] = await Promise.all([
    prisma.personEntity.findUnique({
      where: { personId_entityId: { personId, entityId } },
      select: { personId: true },
    }),
    prisma.expertRequest.findFirst({ where: { personId, entityId, status: "PENDING" }, select: { id: true } }),
  ]);
  if (linked || pending) return;

  const note = String(formData.get("note") ?? "").trim() || null;
  const req = await prisma.expertRequest.create({
    data: { personId, entityId, requestedById: ctx.userId, note },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "ExpertRequest",
    resourceId: req.id,
    after: toJsonSafe(req),
  });
  revalidatePath("/catalog");
}

function assertSuper(ctx: SessionContext) {
  if (ctx.roleName !== "SUPER_ADMIN") throw new Error("Forbidden");
}

// Qatar Foundation (super admin) approves a request: link the expert to the
// requesting entity, unlocking the full profile.
export async function approveRequest(id: string) {
  const ctx = await requireSession();
  assertSuper(ctx);
  const req = await prisma.expertRequest.findUnique({ where: { id } });
  if (!req || req.status !== "PENDING") return;

  await prisma.$transaction([
    prisma.personEntity.upsert({
      where: { personId_entityId: { personId: req.personId, entityId: req.entityId } },
      update: {},
      create: { personId: req.personId, entityId: req.entityId },
    }),
    prisma.expertRequest.update({
      where: { id },
      data: { status: "APPROVED", decidedById: ctx.userId, decidedAt: new Date() },
    }),
  ]);
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "GRANT",
    resourceType: "ExpertRequest",
    resourceId: id,
    after: toJsonSafe({ status: "APPROVED", personId: req.personId, entityId: req.entityId }),
  });
  revalidatePath("/admin/requests");
}

export async function declineRequest(id: string) {
  const ctx = await requireSession();
  assertSuper(ctx);
  const req = await prisma.expertRequest.findUnique({ where: { id } });
  if (!req || req.status !== "PENDING") return;

  await prisma.expertRequest.update({
    where: { id },
    data: { status: "DECLINED", decidedById: ctx.userId, decidedAt: new Date() },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "ExpertRequest",
    resourceId: id,
    after: toJsonSafe({ status: "DECLINED" }),
  });
  revalidatePath("/admin/requests");
}
