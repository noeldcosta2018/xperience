"use server";

import { revalidatePath } from "next/cache";
import type { UserStatus } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession, type SessionContext } from "@/lib/auth/session";
import { canManageUsers } from "@/lib/access/can";
import { hashPassword } from "@/lib/auth/password";
import { writeAudit, toJsonSafe } from "@/lib/audit";

function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}

async function requireUserAdmin(): Promise<SessionContext> {
  const ctx = await requireSession();
  if (!canManageUsers(ctx.roleName)) throw new Error("Forbidden");
  return ctx;
}

// ENTITY_ADMIN may not grant SUPER_ADMIN or act outside its own entity.
async function guardEntityAdminScope(ctx: SessionContext, entityId: string, roleId: string) {
  if (ctx.roleName === "SUPER_ADMIN") return;
  if (entityId !== ctx.qfEntityId) throw new Error("Forbidden");
  const role = await prisma.role.findUnique({ where: { id: roleId }, select: { name: true } });
  if (role?.name === "SUPER_ADMIN") throw new Error("Forbidden");
}

export async function createUser(formData: FormData) {
  const ctx = await requireUserAdmin();
  const entityId = ctx.roleName === "SUPER_ADMIN" ? str(formData, "qfEntityId") : ctx.qfEntityId;
  const roleId = str(formData, "roleId");
  await guardEntityAdminScope(ctx, entityId, roleId);

  const password = str(formData, "password");
  if (password.length < 8) throw new Error("Password must be at least 8 characters");
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      name: str(formData, "name"),
      email: str(formData, "email").toLowerCase(),
      passwordHash,
      qfEntityId: entityId,
      roleId,
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "User",
    resourceId: user.id,
    after: { email: user.email, qfEntityId: entityId, roleId },
  });
  revalidatePath("/admin/users");
}

export async function updateUser(id: string, formData: FormData) {
  const ctx = await requireUserAdmin();
  const before = await prisma.user.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");

  const roleId = str(formData, "roleId") || before.roleId;
  await guardEntityAdminScope(ctx, before.qfEntityId, roleId);

  const user = await prisma.user.update({
    where: { id },
    data: {
      roleId,
      status: (str(formData, "status") || before.status) as UserStatus,
    },
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "User",
    resourceId: id,
    before: toJsonSafe({ roleId: before.roleId, status: before.status }),
    after: toJsonSafe({ roleId: user.roleId, status: user.status }),
  });
  revalidatePath("/admin/users");
}
