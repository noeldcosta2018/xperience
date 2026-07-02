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

async function requireTaxonomyAdmin() {
  const ctx = await requireSession();
  if (!canManageTaxonomies(ctx.roleName)) throw new Error("Forbidden");
  return ctx;
}

export async function createExpertise(formData: FormData) {
  const ctx = await requireTaxonomyAdmin();
  const name = str(formData, "name");
  if (!name) return;
  const expertise = await prisma.expertise.create({ data: { name } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Expertise",
    resourceId: expertise.id,
    after: toJsonSafe(expertise),
  });
  revalidatePath("/admin/expertise");
}

export async function renameExpertise(id: string, formData: FormData) {
  const ctx = await requireTaxonomyAdmin();
  const before = await prisma.expertise.findUnique({ where: { id } });
  const expertise = await prisma.expertise.update({
    where: { id },
    data: { name: str(formData, "name") },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Expertise",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(expertise),
  });
  revalidatePath("/admin/expertise");
}
