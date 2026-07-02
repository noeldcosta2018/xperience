"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { canManageTaxonomies } from "@/lib/access/can";
import { writeAudit, toJsonSafe } from "@/lib/audit";

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}
function optStr(fd: FormData, key: string): string | null {
  const s = str(fd, key);
  return s === "" ? null : s;
}

async function requireTaxonomyAdmin() {
  const ctx = await requireSession();
  if (!canManageTaxonomies(ctx.roleName)) throw new Error("Forbidden");
  return ctx;
}

// ---- Tag categories ------------------------------------------------------
export async function createTagCategory(formData: FormData) {
  const ctx = await requireTaxonomyAdmin();
  const category = await prisma.tagCategory.create({
    data: { name: str(formData, "name"), description: optStr(formData, "description") },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "TagCategory",
    resourceId: category.id,
    after: toJsonSafe(category),
  });
  revalidatePath("/admin/tags");
}

export async function renameTagCategory(id: string, formData: FormData) {
  const ctx = await requireTaxonomyAdmin();
  const before = await prisma.tagCategory.findUnique({ where: { id } });
  const category = await prisma.tagCategory.update({
    where: { id },
    data: { name: str(formData, "name") },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "TagCategory",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(category),
  });
  revalidatePath("/admin/tags");
}

export async function setTagCategoryArchived(id: string, archived: boolean) {
  const ctx = await requireTaxonomyAdmin();
  await prisma.tagCategory.update({ where: { id }, data: { archived } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "TagCategory",
    resourceId: id,
    after: { archived },
  });
  revalidatePath("/admin/tags");
}

// ---- Tags ----------------------------------------------------------------
export async function createTag(formData: FormData) {
  const ctx = await requireTaxonomyAdmin();
  const tag = await prisma.tag.create({
    data: {
      name: str(formData, "name"),
      categoryId: str(formData, "categoryId"),
      description: optStr(formData, "description"),
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Tag",
    resourceId: tag.id,
    after: toJsonSafe(tag),
  });
  revalidatePath("/admin/tags");
}

export async function renameTag(id: string, formData: FormData) {
  const ctx = await requireTaxonomyAdmin();
  const before = await prisma.tag.findUnique({ where: { id } });
  const tag = await prisma.tag.update({
    where: { id },
    data: { name: str(formData, "name") },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Tag",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(tag),
  });
  revalidatePath("/admin/tags");
}

export async function setTagArchived(id: string, archived: boolean) {
  const ctx = await requireTaxonomyAdmin();
  await prisma.tag.update({ where: { id }, data: { archived } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Tag",
    resourceId: id,
    after: { archived },
  });
  revalidatePath("/admin/tags");
}
