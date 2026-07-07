import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { writeAudit, toJsonSafe } from "@/lib/audit";

// The flexible workflow engine. A WorkflowDefinition holds up to five ordered
// stages (levels). Starting a subject creates an instance and its first step;
// acting on a step advances, restarts, steps back, or resolves the instance.
// When an instance resolves, onInstanceResolved applies the domain effect
// (e.g. linking an expert to an entity). Actor ids are User.id strings.

export type Actor = { userId: string; roleName: string; qfEntityId: string };

export type WorkflowSubject =
  | "EXPERT_REQUEST"
  | "PERSON"
  | "ORGANIZATION"
  | "POSITION"
  | "TASK"
  | "GENERIC";

export type StartInput = {
  definitionId?: string;
  subjectType: WorkflowSubject;
  subjectId?: string | null;
  title: string;
  initiatorId: string;
  entityId?: string | null;
};

function dueAt(slaHours?: number | null): Date | null {
  return slaHours ? new Date(Date.now() + slaHours * 3600 * 1000) : null;
}

// Pick the definition to run: an explicit id, else the entity's own active
// definition for this subject, else a global (entity-less) active one.
export async function resolveDefinition(subjectType: WorkflowSubject, entityId?: string | null) {
  const active = { isActive: true, subjectType };
  if (entityId) {
    const own = await prisma.workflowDefinition.findFirst({
      where: { ...active, qfEntityId: entityId },
      include: { stages: { orderBy: { level: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
    if (own && own.stages.length) return own;
  }
  const shared = await prisma.workflowDefinition.findFirst({
    where: { ...active, qfEntityId: null },
    include: { stages: { orderBy: { level: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  return shared && shared.stages.length ? shared : null;
}

type StageLite = {
  id: string;
  level: number;
  name: string;
  type: "REVIEW" | "TASK" | "APPROVAL";
  assigneeType: "ROLE" | "USER" | "ENTITY_ADMIN" | "SUPER_ADMIN" | "INITIATOR";
  assigneeRole: string | null;
  assigneeUserId: string | null;
  assigneeEntityId: string | null;
  slaHours: number | null;
};

function stepFromStage(
  stage: StageLite,
  instance: { id: string; qfEntityId: string | null; initiatedById: string },
): Prisma.WorkflowStepCreateManyInput {
  return {
    instanceId: instance.id,
    stageId: stage.id,
    level: stage.level,
    name: stage.name,
    type: stage.type,
    status: "PENDING",
    assigneeType: stage.assigneeType,
    assigneeRole: stage.assigneeRole,
    assigneeUserId:
      stage.assigneeType === "INITIATOR" ? instance.initiatedById : stage.assigneeUserId,
    assigneeEntityId: stage.assigneeEntityId ?? instance.qfEntityId ?? null,
    dueAt: dueAt(stage.slaHours),
  };
}

// Start a workflow for a subject. Returns the instance, or null if no active
// definition exists (the caller then keeps its own fallback behaviour).
export async function startWorkflow(input: StartInput) {
  const def = input.definitionId
    ? await prisma.workflowDefinition.findUnique({
        where: { id: input.definitionId },
        include: { stages: { orderBy: { level: "asc" } } },
      })
    : await resolveDefinition(input.subjectType, input.entityId);
  if (!def || !def.stages.length) return null;

  const instance = await prisma.workflowInstance.create({
    data: {
      definitionId: def.id,
      subjectType: input.subjectType,
      subjectId: input.subjectId ?? null,
      title: input.title,
      status: "IN_PROGRESS",
      currentLevel: def.stages[0].level,
      initiatedById: input.initiatorId,
      qfEntityId: input.entityId ?? null,
    },
  });
  await prisma.workflowStep.create({
    data: stepFromStage(def.stages[0] as StageLite, instance),
  });
  await writeAudit({
    userId: input.initiatorId,
    qfEntityId: input.entityId ?? "",
    action: "CREATE",
    resourceType: "WorkflowInstance",
    resourceId: instance.id,
    after: toJsonSafe({ definition: def.name, subjectType: input.subjectType, title: input.title }),
  });
  return instance;
}

// Can this actor act on this step? Super admin can always act.
export function canActOnStep(
  step: {
    assigneeType: string;
    assigneeRole: string | null;
    assigneeUserId: string | null;
    assigneeEntityId: string | null;
  },
  instance: { initiatedById: string },
  actor: Actor,
): boolean {
  if (actor.roleName === "SUPER_ADMIN") return true;
  switch (step.assigneeType) {
    case "USER":
      return step.assigneeUserId === actor.userId;
    case "ROLE":
      return step.assigneeRole === actor.roleName;
    case "ENTITY_ADMIN":
      return (
        actor.roleName === "ENTITY_ADMIN" &&
        (!step.assigneeEntityId || step.assigneeEntityId === actor.qfEntityId)
      );
    case "SUPER_ADMIN":
      return false; // handled above
    case "INITIATOR":
      return instance.initiatedById === actor.userId;
    default:
      return false;
  }
}

export type StepAction = "APPROVE" | "REJECT" | "COMPLETE" | "REASSIGN" | "COMMENT";

// Act on the current step. Advances to the next level, restarts, steps back,
// or resolves the instance depending on the action and the stage's onReject.
export async function actOnStep(opts: {
  stepId: string;
  action: StepAction;
  comment?: string | null;
  reassignToUserId?: string | null;
  actor: Actor;
}) {
  const step = await prisma.workflowStep.findUnique({
    where: { id: opts.stepId },
    include: { instance: { include: { definition: { include: { stages: { orderBy: { level: "asc" } } } } } } },
  });
  if (!step) throw new Error("Step not found");
  const instance = step.instance;
  if (instance.status !== "IN_PROGRESS") throw new Error("Instance is not active");
  if (step.status !== "PENDING" && step.status !== "IN_PROGRESS")
    throw new Error("Step already resolved");
  if (!canActOnStep(step, instance, opts.actor)) throw new Error("Not authorised for this step");

  const stages = instance.definition.stages as StageLite[];
  const comment = opts.comment?.trim() || null;

  // Comment-only: annotate without advancing.
  if (opts.action === "COMMENT") {
    await prisma.workflowStep.update({ where: { id: step.id }, data: { comment } });
    return audit(instance.id, step.id, "COMMENT", opts.actor, instance.qfEntityId);
  }

  // Reassign: move the step to another user.
  if (opts.action === "REASSIGN") {
    await prisma.workflowStep.update({
      where: { id: step.id },
      data: {
        assigneeType: "USER",
        assigneeUserId: opts.reassignToUserId ?? null,
        assigneeRole: null,
        comment,
      },
    });
    return audit(instance.id, step.id, "REASSIGN", opts.actor, instance.qfEntityId);
  }

  const approved = opts.action === "APPROVE" || opts.action === "COMPLETE";

  // Close the current step.
  await prisma.workflowStep.update({
    where: { id: step.id },
    data: {
      status: approved ? (step.type === "APPROVAL" ? "APPROVED" : "DONE") : "REJECTED",
      decidedById: opts.actor.userId,
      decidedAt: new Date(),
      comment,
    },
  });

  if (approved) {
    const next = stages.find((s) => s.level > step.level);
    if (next) {
      await prisma.workflowStep.create({ data: stepFromStage(next, instance) });
      await prisma.workflowInstance.update({
        where: { id: instance.id },
        data: { currentLevel: next.level },
      });
    } else {
      await resolveInstance(instance.id, true, opts.actor);
    }
    return audit(instance.id, step.id, "APPROVE", opts.actor, instance.qfEntityId);
  }

  // Rejected: apply the stage's onReject behaviour.
  const stage = stages.find((s) => s.level === step.level);
  const behavior = stage?.["onReject" as keyof StageLite] as unknown as string | undefined;
  const onReject = (behavior as "RESTART" | "STEP_BACK" | "CANCEL") ?? "CANCEL";

  if (onReject === "RESTART") {
    await prisma.workflowStep.create({ data: stepFromStage(stages[0], instance) });
    await prisma.workflowInstance.update({
      where: { id: instance.id },
      data: { currentLevel: stages[0].level },
    });
  } else if (onReject === "STEP_BACK" && step.level > stages[0].level) {
    const prev = [...stages].reverse().find((s) => s.level < step.level)!;
    await prisma.workflowStep.create({ data: stepFromStage(prev, instance) });
    await prisma.workflowInstance.update({
      where: { id: instance.id },
      data: { currentLevel: prev.level },
    });
  } else {
    await resolveInstance(instance.id, false, opts.actor);
  }
  return audit(instance.id, step.id, "REJECT", opts.actor, instance.qfEntityId);
}

async function audit(
  instanceId: string,
  stepId: string,
  action: string,
  actor: Actor,
  entityId: string | null,
) {
  await writeAudit({
    userId: actor.userId,
    qfEntityId: entityId ?? actor.qfEntityId,
    action: "STATUS_CHANGE",
    resourceType: "WorkflowStep",
    resourceId: stepId,
    after: toJsonSafe({ instanceId, action }),
  });
}

// Close an instance and apply the domain effect for its subject.
export async function resolveInstance(instanceId: string, approved: boolean, actor: Actor) {
  const instance = await prisma.workflowInstance.update({
    where: { id: instanceId },
    data: { status: approved ? "APPROVED" : "REJECTED", closedAt: new Date() },
  });
  await onInstanceResolved(instance, approved, actor);
}

// The domain effect of a resolved instance, by subject type.
async function onInstanceResolved(
  instance: { subjectType: string; subjectId: string | null },
  approved: boolean,
  actor: Actor,
) {
  if (!instance.subjectId) return;

  if (instance.subjectType === "EXPERT_REQUEST") {
    const req = await prisma.expertRequest.findUnique({ where: { id: instance.subjectId } });
    if (!req || req.status !== "PENDING") return;
    if (approved) {
      await prisma.$transaction([
        prisma.personEntity.upsert({
          where: { personId_entityId: { personId: req.personId, entityId: req.entityId } },
          update: {},
          create: { personId: req.personId, entityId: req.entityId },
        }),
        prisma.expertRequest.update({
          where: { id: req.id },
          data: { status: "APPROVED", decidedById: actor.userId, decidedAt: new Date() },
        }),
      ]);
      await writeAudit({
        userId: actor.userId,
        qfEntityId: req.entityId,
        action: "GRANT",
        resourceType: "ExpertRequest",
        resourceId: req.id,
        after: toJsonSafe({ status: "APPROVED", via: "workflow", personId: req.personId, entityId: req.entityId }),
      });
    } else {
      await prisma.expertRequest.update({
        where: { id: req.id },
        data: { status: "DECLINED", decidedById: actor.userId, decidedAt: new Date() },
      });
    }
    return;
  }

  if (instance.subjectType === "TASK") {
    await prisma.task
      .update({
        where: { id: instance.subjectId },
        data: approved
          ? { status: "DONE", completedAt: new Date() }
          : { status: "IN_PROGRESS" },
      })
      .catch(() => {});
  }
}
