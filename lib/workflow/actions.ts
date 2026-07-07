"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireSession, type SessionContext } from "@/lib/auth/session";
import { actOnStep, startWorkflow, type Actor, type StepAction, type WorkflowSubject } from "./engine";

function actorOf(ctx: SessionContext): Actor {
  return { userId: ctx.userId, roleName: ctx.roleName, qfEntityId: ctx.qfEntityId };
}

const SUBJECTS: WorkflowSubject[] = ["EXPERT_REQUEST", "PERSON", "ORGANIZATION", "POSITION", "TASK", "GENERIC"];
const STAGE_TYPES = ["REVIEW", "TASK", "APPROVAL"] as const;
const ASSIGNEE_TYPES = ["ROLE", "USER", "ENTITY_ADMIN", "SUPER_ADMIN", "INITIATOR"] as const;
const REJECT_BEHAVIORS = ["RESTART", "STEP_BACK", "CANCEL"] as const;

// ---- step actions (in the "My work" queue / instance page) ----
export async function actStep(stepId: string, formData: FormData) {
  const ctx = await requireSession();
  const action = String(formData.get("action") ?? "") as StepAction;
  if (!["APPROVE", "REJECT", "COMPLETE", "REASSIGN", "COMMENT"].includes(action)) return;
  await actOnStep({
    stepId,
    action,
    comment: String(formData.get("comment") ?? "") || null,
    reassignToUserId: String(formData.get("reassignToUserId") ?? "") || null,
    actor: actorOf(ctx),
  });
  revalidatePath("/workflows");
  revalidatePath(`/workflows/${String(formData.get("instanceId") ?? "")}`);
}

// Start an ad-hoc workflow (a generic review or task) against a definition.
export async function startGenericWorkflow(formData: FormData) {
  const ctx = await requireSession();
  const title = String(formData.get("title") ?? "").trim();
  const definitionId = String(formData.get("definitionId") ?? "") || undefined;
  if (!title) return;
  await startWorkflow({
    definitionId,
    subjectType: "GENERIC",
    subjectId: null,
    title,
    initiatorId: ctx.userId,
    entityId: ctx.qfEntityId,
  });
  revalidatePath("/workflows");
}

// ---- admin builder ----
function assertCanManage(ctx: SessionContext, defEntityId: string | null) {
  if (ctx.roleName === "SUPER_ADMIN") return;
  if (ctx.roleName === "ENTITY_ADMIN" && defEntityId === ctx.qfEntityId) return;
  throw new Error("Forbidden");
}

export async function createDefinition(formData: FormData) {
  const ctx = await requireSession();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  const subjectType = (String(formData.get("subjectType") ?? "GENERIC") as WorkflowSubject);
  const scope = String(formData.get("scope") ?? "entity"); // "global" | "entity"
  // Entity admins can only create definitions scoped to their own entity.
  const qfEntityId =
    ctx.roleName === "SUPER_ADMIN" && scope === "global" ? null : ctx.qfEntityId;
  assertCanManage(ctx, qfEntityId);
  const def = await prisma.workflowDefinition.create({
    data: {
      name,
      description: String(formData.get("description") ?? "") || null,
      subjectType: SUBJECTS.includes(subjectType) ? subjectType : "GENERIC",
      qfEntityId,
      createdById: ctx.userId,
    },
  });
  revalidatePath("/admin/workflows");
  revalidatePath(`/admin/workflows/${def.id}`);
}

export async function updateDefinition(id: string, formData: FormData) {
  const ctx = await requireSession();
  const def = await prisma.workflowDefinition.findUnique({ where: { id } });
  if (!def) return;
  assertCanManage(ctx, def.qfEntityId);
  await prisma.workflowDefinition.update({
    where: { id },
    data: {
      name: String(formData.get("name") ?? def.name).trim() || def.name,
      description: String(formData.get("description") ?? "") || null,
      isActive: formData.get("isActive") != null,
    },
  });
  revalidatePath("/admin/workflows");
  revalidatePath(`/admin/workflows/${id}`);
}

export async function deleteDefinition(id: string) {
  const ctx = await requireSession();
  const def = await prisma.workflowDefinition.findUnique({ where: { id } });
  if (!def) return;
  assertCanManage(ctx, def.qfEntityId);
  await prisma.workflowDefinition.delete({ where: { id } });
  revalidatePath("/admin/workflows");
}

export async function addStage(definitionId: string, formData: FormData) {
  const ctx = await requireSession();
  const def = await prisma.workflowDefinition.findUnique({
    where: { id: definitionId },
    include: { stages: true },
  });
  if (!def) return;
  assertCanManage(ctx, def.qfEntityId);
  if (def.stages.length >= 5) throw new Error("A workflow may have at most 5 levels");
  const level = def.stages.reduce((m, s) => Math.max(m, s.level), 0) + 1;
  const assigneeType = String(formData.get("assigneeType") ?? "ROLE");
  await prisma.workflowStage.create({
    data: {
      definitionId,
      level,
      name: String(formData.get("name") ?? `Level ${level}`).trim() || `Level ${level}`,
      type: pick(STAGE_TYPES, formData.get("type"), "APPROVAL"),
      assigneeType: pick(ASSIGNEE_TYPES, assigneeType, "ROLE"),
      assigneeRole: assigneeType === "ROLE" ? String(formData.get("assigneeRole") ?? "") || null : null,
      assigneeUserId: assigneeType === "USER" ? String(formData.get("assigneeUserId") ?? "") || null : null,
      assigneeEntityId: assigneeType === "ENTITY_ADMIN" ? String(formData.get("assigneeEntityId") ?? "") || null : null,
      slaHours: intOrNull(formData.get("slaHours")),
      onReject: pick(REJECT_BEHAVIORS, formData.get("onReject"), "RESTART"),
    },
  });
  revalidatePath(`/admin/workflows/${definitionId}`);
}

export async function removeStage(stageId: string) {
  const ctx = await requireSession();
  const stage = await prisma.workflowStage.findUnique({
    where: { id: stageId },
    include: { definition: true },
  });
  if (!stage) return;
  assertCanManage(ctx, stage.definition.qfEntityId);
  await prisma.workflowStage.delete({ where: { id: stageId } });
  revalidatePath(`/admin/workflows/${stage.definitionId}`);
}

// helpers
function pick<T extends readonly string[]>(allowed: T, v: FormDataEntryValue | null, dflt: T[number]): T[number] {
  const s = String(v ?? "");
  return (allowed as readonly string[]).includes(s) ? (s as T[number]) : dflt;
}
function intOrNull(v: FormDataEntryValue | null): number | null {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}
