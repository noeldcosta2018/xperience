import { prisma } from "@/lib/db/prisma";
import type { SessionContext } from "@/lib/auth/session";
import { canRegisterPositions } from "@/lib/access/can";

export function assertCanCreatePosition(ctx: SessionContext) {
  if (!canRegisterPositions(ctx.roleName)) throw new Error("Forbidden");
}

// SUPER_ADMIN manages any position; ENTITY_ADMIN only its own entity's.
export async function assertCanManagePosition(ctx: SessionContext, positionId: string) {
  if (ctx.roleName === "SUPER_ADMIN") return;
  if (ctx.roleName !== "ENTITY_ADMIN") throw new Error("Forbidden");
  const pos = await prisma.position.findUnique({
    where: { id: positionId },
    select: { qfEntityId: true },
  });
  if (!pos || pos.qfEntityId !== ctx.qfEntityId) throw new Error("Forbidden");
}
