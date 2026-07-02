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
function int(fd: FormData, key: string, fallback: number): number {
  const n = Number.parseInt(str(fd, key), 10);
  return Number.isFinite(n) ? n : fallback;
}
function bool(fd: FormData, key: string): boolean {
  return fd.get(key) === "on" || fd.get(key) === "1" || fd.get(key) === "true";
}

async function requireTaxonomyAdmin() {
  const ctx = await requireSession();
  if (!canManageTaxonomies(ctx.roleName)) throw new Error("Forbidden");
  return ctx;
}

export async function createMappingStatus(formData: FormData) {
  const ctx = await requireTaxonomyAdmin();
  const name = str(formData, "name");
  if (!name) return;
  const status = await prisma.mappingStatus.create({
    data: {
      name,
      order: int(formData, "order", 99),
      isTerminal: bool(formData, "isTerminal"),
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "MappingStatus",
    resourceId: status.id,
    after: toJsonSafe(status),
  });
  revalidatePath("/admin/statuses");
}

export async function updateMappingStatus(id: string, formData: FormData) {
  const ctx = await requireTaxonomyAdmin();
  const before = await prisma.mappingStatus.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const status = await prisma.mappingStatus.update({
    where: { id },
    data: {
      name: str(formData, "name") || before.name,
      order: int(formData, "order", before.order),
      isTerminal: bool(formData, "isTerminal"),
      isActive: bool(formData, "isActive"),
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "MappingStatus",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(status),
  });
  revalidatePath("/admin/statuses");
}
