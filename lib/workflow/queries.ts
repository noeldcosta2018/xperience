import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { Actor } from "./engine";

// The steps this actor can act on now (their "My work" queue).
function queueWhere(actor: Actor): Prisma.WorkflowStepWhereInput {
  const or: Prisma.WorkflowStepWhereInput[] = [
    { assigneeType: "USER", assigneeUserId: actor.userId },
    { assigneeType: "ROLE", assigneeRole: actor.roleName },
    { assigneeType: "INITIATOR", instance: { initiatedById: actor.userId } },
  ];
  if (actor.roleName === "SUPER_ADMIN") {
    or.push({ assigneeType: "SUPER_ADMIN" });
  }
  if (actor.roleName === "ENTITY_ADMIN") {
    or.push({
      assigneeType: "ENTITY_ADMIN",
      OR: [{ assigneeEntityId: null }, { assigneeEntityId: actor.qfEntityId }],
    });
  }
  return {
    status: { in: ["PENDING", "IN_PROGRESS"] },
    instance: { status: "IN_PROGRESS" },
    OR: or,
  };
}

export async function countMyQueue(actor: Actor): Promise<number> {
  return prisma.workflowStep.count({ where: queueWhere(actor) });
}

export async function listMyQueue(actor: Actor) {
  const steps = await prisma.workflowStep.findMany({
    where: queueWhere(actor),
    orderBy: [{ dueAt: "asc" }, { createdAt: "asc" }],
    include: {
      instance: {
        select: {
          id: true,
          title: true,
          subjectType: true,
          currentLevel: true,
          initiatedById: true,
          qfEntity: { select: { name: true } },
          definition: { select: { name: true, stages: { select: { id: true } } } },
        },
      },
    },
  });
  const now = Date.now();
  return steps.map((s) => ({
    id: s.id,
    name: s.name,
    type: s.type as string,
    level: s.level,
    totalLevels: s.instance.definition.stages.length,
    instanceId: s.instance.id,
    instanceTitle: s.instance.title,
    subjectType: s.instance.subjectType as string,
    definitionName: s.instance.definition.name,
    entityName: s.instance.qfEntity?.name ?? null,
    overdue: s.dueAt ? s.dueAt.getTime() < now : false,
    dueAt: s.dueAt,
  }));
}

// Instances this actor initiated (to track their own submissions).
export async function listMyInstances(actor: Actor) {
  return prisma.workflowInstance.findMany({
    where: { initiatedById: actor.userId },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      title: true,
      subjectType: true,
      status: true,
      currentLevel: true,
      createdAt: true,
      definition: { select: { name: true, stages: { select: { id: true } } } },
    },
  });
}

export async function getInstance(id: string) {
  const instance = await prisma.workflowInstance.findUnique({
    where: { id },
    include: {
      definition: { include: { stages: { orderBy: { level: "asc" } } } },
      steps: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!instance) return null;

  const userIds = [
    ...new Set([
      instance.initiatedById,
      ...instance.steps.map((s) => s.decidedById).filter(Boolean),
      ...instance.steps.map((s) => s.assigneeUserId).filter(Boolean),
    ]),
  ] as string[];
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true },
  });
  const nameById = new Map(users.map((u) => [u.id, u.name]));
  return { instance, nameById };
}

// Workflow definitions the actor may manage. Super admin sees all; an entity
// admin sees the shared (global) definitions plus its own.
export async function listDefinitions(actor: Actor) {
  const where: Prisma.WorkflowDefinitionWhereInput =
    actor.roleName === "SUPER_ADMIN"
      ? {}
      : { OR: [{ qfEntityId: null }, { qfEntityId: actor.qfEntityId }] };
  return prisma.workflowDefinition.findMany({
    where,
    orderBy: [{ subjectType: "asc" }, { createdAt: "asc" }],
    include: {
      stages: { orderBy: { level: "asc" } },
      qfEntity: { select: { name: true } },
      _count: { select: { instances: true } },
    },
  });
}

export async function getDefinition(id: string) {
  return prisma.workflowDefinition.findUnique({
    where: { id },
    include: { stages: { orderBy: { level: "asc" } }, qfEntity: { select: { name: true } } },
  });
}
