"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ProjectStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { writeAudit } from "@/lib/audit";

const STATUSES: ProjectStatus[] = ["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED"];

function str(v: FormDataEntryValue | null): string {
  return (v ?? "").toString();
}
function parseDate(v: FormDataEntryValue | null): Date | null {
  const s = str(v).trim();
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Create a project, owned by the creator's entity. Audited.
export async function createProject(formData: FormData) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) return;

  const name = str(formData.get("name")).trim();
  if (!name) return;
  const status = str(formData.get("status")) as ProjectStatus;

  const project = await prisma.project.create({
    data: {
      name,
      description: str(formData.get("description")).trim() || null,
      status: STATUSES.includes(status) ? status : "ACTIVE",
      startDate: parseDate(formData.get("startDate")),
      endDate: parseDate(formData.get("endDate")),
      qfEntityId: ctx.qfEntityId,
      createdById: ctx.userId,
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Project",
    resourceId: project.id,
    after: { name, status: project.status },
  });
  revalidatePath("/projects");
  redirect(`/projects/${project.id}`);
}

// Update a project's core fields. Audited.
export async function updateProject(id: string, formData: FormData) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) return;
  const status = str(formData.get("status")) as ProjectStatus;
  await prisma.project.update({
    where: { id },
    data: {
      name: str(formData.get("name")).trim() || undefined,
      description: str(formData.get("description")).trim() || null,
      status: STATUSES.includes(status) ? status : undefined,
      startDate: parseDate(formData.get("startDate")),
      endDate: parseDate(formData.get("endDate")),
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Project",
    resourceId: id,
    after: { status },
  });
  revalidatePath(`/projects/${id}`);
}

// Soft-delete (archive) a project.
export async function softDeleteProject(id: string) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) return;
  await prisma.project.update({ where: { id }, data: { deletedAt: new Date() } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE",
    resourceType: "Project",
    resourceId: id,
  });
  revalidatePath("/projects");
  redirect("/projects");
}

// Add a person to a project with a role. Audited.
export async function addProjectMember(projectId: string, formData: FormData) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) return;
  const personId = str(formData.get("personId")).trim();
  if (!personId) return;
  const existing = await prisma.projectMember.findFirst({ where: { projectId, personId } });
  if (existing) return;

  const member = await prisma.projectMember.create({
    data: { projectId, personId, role: str(formData.get("role")).trim() || null },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "ProjectMember",
    resourceId: member.id,
    after: { projectId, personId },
  });
  revalidatePath(`/projects/${projectId}`);
}

// Remove a member from a project.
export async function removeProjectMember(memberId: string) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) return;
  const before = await prisma.projectMember.findUnique({ where: { id: memberId } });
  if (!before) return;
  await prisma.projectMember.delete({ where: { id: memberId } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE",
    resourceType: "ProjectMember",
    resourceId: memberId,
    before: { projectId: before.projectId, personId: before.personId },
  });
  revalidatePath(`/projects/${before.projectId}`);
}
