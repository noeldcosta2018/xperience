"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { writeAudit } from "@/lib/audit";
import type { TaskPriority, TaskStatus, TaskSubjectType } from "@prisma/client";

const STATUSES: TaskStatus[] = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE", "BLOCKED"];
const PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"];
const SUBJECTS: TaskSubjectType[] = ["PERSON", "ORGANIZATION", "POSITION"];

// Create a task in the current user's entity. Any authenticated user can raise
// a task (collaboration); assignment/review drive the workflow.
export async function createTask(formData: FormData) {
  const ctx = await requireSession();
  const title = (formData.get("title") ?? "").toString().trim();
  if (!title) return;

  const description = (formData.get("description") ?? "").toString().trim() || null;
  const assigneeId = (formData.get("assigneeId") ?? "").toString() || null;
  const priorityRaw = (formData.get("priority") ?? "MEDIUM").toString() as TaskPriority;
  const priority = PRIORITIES.includes(priorityRaw) ? priorityRaw : "MEDIUM";
  const dueRaw = (formData.get("dueDate") ?? "").toString();
  const dueDate = dueRaw ? new Date(dueRaw) : null;
  const subjectTypeRaw = (formData.get("subjectType") ?? "").toString() as TaskSubjectType;
  const subjectType = SUBJECTS.includes(subjectTypeRaw) ? subjectTypeRaw : null;
  const subjectId = subjectType ? (formData.get("subjectId") ?? "").toString() || null : null;

  const task = await prisma.task.create({
    data: {
      title,
      description,
      priority,
      dueDate,
      assigneeId,
      createdById: ctx.userId,
      qfEntityId: ctx.qfEntityId,
      subjectType,
      subjectId,
    },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Task",
    resourceId: task.id,
    after: { title, priority, status: task.status },
  });
  revalidatePath("/tasks");
}

// Move a task through the workflow (TODO -> IN_PROGRESS -> IN_REVIEW -> DONE,
// with BLOCKED as a side state). Audited as a status change.
export async function setTaskStatus(taskId: string, status: string) {
  const ctx = await requireSession();
  if (!STATUSES.includes(status as TaskStatus)) return;
  const next = status as TaskStatus;

  const before = await prisma.task.findUnique({ where: { id: taskId }, select: { status: true } });
  if (!before) return;

  await prisma.task.update({
    where: { id: taskId },
    data: { status: next, completedAt: next === "DONE" ? new Date() : null },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "STATUS_CHANGE",
    resourceType: "Task",
    resourceId: taskId,
    before: { status: before.status },
    after: { status: next },
  });
  revalidatePath("/tasks");
}
