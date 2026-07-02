"use server";

import { revalidatePath } from "next/cache";
import type { QFEntityStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { canManageEntities } from "@/lib/access/can";
import { writeAudit, toJsonSafe } from "@/lib/audit";

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}
function optStr(fd: FormData, key: string): string | null {
  const s = str(fd, key);
  return s === "" ? null : s;
}

async function requireEntityAdmin() {
  const ctx = await requireSession();
  if (!canManageEntities(ctx.roleName)) throw new Error("Forbidden");
  return ctx;
}

export async function createEntity(formData: FormData) {
  const ctx = await requireEntityAdmin();
  const entity = await prisma.qFEntity.create({
    data: {
      name: str(formData, "name"),
      slug: str(formData, "slug").toLowerCase(),
      primaryColor: optStr(formData, "primaryColor"),
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "QFEntity",
    resourceId: entity.id,
    after: toJsonSafe(entity),
  });
  revalidatePath("/admin/entities");
}

export async function updateEntity(id: string, formData: FormData) {
  const ctx = await requireEntityAdmin();
  const before = await prisma.qFEntity.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");
  const entity = await prisma.qFEntity.update({
    where: { id },
    data: {
      name: str(formData, "name"),
      primaryColor: optStr(formData, "primaryColor"),
      status: (str(formData, "status") || "ACTIVE") as QFEntityStatus,
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "QFEntity",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(entity),
  });
  revalidatePath("/admin/entities");
}
