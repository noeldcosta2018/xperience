"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { writeAudit } from "@/lib/audit";

export async function setFieldGating(enabled: boolean) {
  const ctx = await requireSession();
  if (ctx.roleName !== "SUPER_ADMIN") throw new Error("Forbidden");

  await prisma.appConfig.upsert({
    where: { key: "fieldGatingEnabled" },
    update: { value: String(enabled) },
    create: { key: "fieldGatingEnabled", value: String(enabled) },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "AppConfig",
    resourceId: "fieldGatingEnabled",
    after: { fieldGatingEnabled: enabled },
  });
  revalidatePath("/admin/settings");
}
