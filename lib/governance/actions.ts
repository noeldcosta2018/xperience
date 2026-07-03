"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { writeAudit } from "@/lib/audit";

// Set an entity's focal person and data-quality SLA. Restricted to a super
// admin, or the entity admin of that entity. Audited.
export async function setEntityGovernance(entityId: string, formData: FormData) {
  const ctx = await requireSession();
  const allowed =
    ctx.roleName === "SUPER_ADMIN" ||
    (ctx.roleName === "ENTITY_ADMIN" && ctx.qfEntityId === entityId);
  if (!allowed) return;

  const focalUserId = (formData.get("focalUserId") ?? "").toString() || null;
  const slaRaw = (formData.get("slaDays") ?? "").toString().trim();
  const parsed = slaRaw ? parseInt(slaRaw, 10) : NaN;
  const dataQualitySlaDays = Number.isFinite(parsed) ? Math.max(0, Math.min(365, parsed)) : null;

  await prisma.qFEntity.update({
    where: { id: entityId },
    data: { focalUserId, dataQualitySlaDays },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "EntityGovernance",
    resourceId: entityId,
    after: { focalUserId, dataQualitySlaDays },
  });
  revalidatePath("/admin/governance");
}
