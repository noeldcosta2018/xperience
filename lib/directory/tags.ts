"use server";

import { revalidatePath } from "next/cache";
import type { TagSubjectType } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { assertCanContribute } from "@/lib/access/guard";
import { writeAudit, toJsonSafe } from "@/lib/audit";

function subjectPath(subjectType: TagSubjectType, subjectId: string): string {
  return subjectType === "PERSON"
    ? `/people/${subjectId}`
    : `/organizations/${subjectId}`;
}

export async function assignTag(
  subjectType: TagSubjectType,
  subjectId: string,
  formData: FormData,
) {
  const ctx = await requireSession();
  await assertCanContribute(ctx, subjectType, subjectId);

  const tagId = typeof formData.get("tagId") === "string" ? String(formData.get("tagId")) : "";
  if (!tagId) return;

  // Avoid duplicate assignments of the same tag to the same subject.
  const existing = await prisma.tagAssignment.findFirst({
    where: { subjectType, subjectId, tagId },
  });
  if (existing) return;

  const assignment = await prisma.tagAssignment.create({
    data: { subjectType, subjectId, tagId, assignedById: ctx.userId },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "TagAssignment",
    resourceId: assignment.id,
    after: toJsonSafe(assignment),
  });
  revalidatePath(subjectPath(subjectType, subjectId));
}

export async function unassignTag(assignmentId: string) {
  const ctx = await requireSession();

  const existing = await prisma.tagAssignment.findUnique({ where: { id: assignmentId } });
  if (!existing) throw new Error("Not found");
  await assertCanContribute(ctx, existing.subjectType, existing.subjectId);

  const before = await prisma.tagAssignment.delete({ where: { id: assignmentId } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE",
    resourceType: "TagAssignment",
    resourceId: assignmentId,
    before: toJsonSafe(before),
  });
  revalidatePath(subjectPath(before.subjectType, before.subjectId));
}
