"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireSession, type SessionContext } from "@/lib/auth/session";
import { writeAudit, toJsonSafe } from "@/lib/audit";
import { startWorkflow, actOnStep, type Actor } from "@/lib/workflow/engine";

// Find the active workflow step (if any) governing an expert request.
async function activeRequestStep(requestId: string) {
  const instance = await prisma.workflowInstance.findFirst({
    where: { subjectType: "EXPERT_REQUEST", subjectId: requestId, status: "IN_PROGRESS" },
    include: {
      steps: {
        where: { status: { in: ["PENDING", "IN_PROGRESS"] } },
        orderBy: { level: "desc" },
        take: 1,
      },
    },
  });
  return instance?.steps[0] ?? null;
}

function actorOf(ctx: SessionContext): Actor {
  return { userId: ctx.userId, roleName: ctx.roleName, qfEntityId: ctx.qfEntityId };
}

// An entity requests access to an expert from the People directory. No-op if the
// expert is already linked to the entity or a request is already pending.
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

  // Route the approval through the workflow engine when a definition exists.
  // If none is configured, the direct super-admin approval below still works.
  try {
    const person = await prisma.person.findUnique({
      where: { id: personId },
      select: { fullName: true },
    });
    await startWorkflow({
      subjectType: "EXPERT_REQUEST",
      subjectId: req.id,
      title: `Expert access: ${person?.fullName ?? "expert"}`,
      initiatorId: ctx.userId,
      entityId,
    });
  } catch {
    // A workflow failure must not block the request itself.
  }

  revalidatePath("/people");
  revalidatePath("/workflows");
}

function assertSuper(ctx: SessionContext) {
  if (ctx.roleName !== "SUPER_ADMIN") throw new Error("Forbidden");
}

// Qatar Foundation (super admin) approves a request. If the request is governed
// by a workflow, act on its current step (the engine performs the link when the
// instance resolves). Otherwise fall back to the direct link below.
export async function approveRequest(id: string) {
  const ctx = await requireSession();
  assertSuper(ctx);
  const req = await prisma.expertRequest.findUnique({ where: { id } });
  if (!req || req.status !== "PENDING") return;

  const step = await activeRequestStep(id);
  if (step) {
    await actOnStep({ stepId: step.id, action: "APPROVE", actor: actorOf(ctx) });
    revalidatePath("/admin/requests");
    revalidatePath("/workflows");
    return;
  }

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

  const step = await activeRequestStep(id);
  if (step) {
    await actOnStep({ stepId: step.id, action: "REJECT", actor: actorOf(ctx) });
    revalidatePath("/admin/requests");
    revalidatePath("/workflows");
    return;
  }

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
