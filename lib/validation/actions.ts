"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { canValidateProfiles } from "@/lib/access/can";
import { writeAudit } from "@/lib/audit";

function revalidate(personId: string) {
  revalidatePath(`/people/${personId}`);
  revalidatePath("/admin/validation");
  revalidatePath("/admin/governance");
  revalidatePath("/insights");
}

// Confirm a person profile as entity-validated. Records the confirming user,
// their QF entity, and the moment. Audited. Bound with the person id so it can
// be used directly as a <form action>.
export async function validateProfile(personId: string) {
  const ctx = await requireSession();
  if (!canValidateProfiles(ctx.roleName)) return;

  const person = await prisma.person.findFirst({
    where: { id: personId, deletedAt: null },
    select: { validationStatus: true },
  });
  if (!person) return;

  await prisma.person.update({
    where: { id: personId },
    data: {
      validationStatus: "VERIFIED",
      validatedById: ctx.userId,
      validatedByEntityId: ctx.qfEntityId,
      validatedAt: new Date(),
    },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "PersonValidation",
    resourceId: personId,
    before: { validationStatus: person.validationStatus },
    after: { validationStatus: "VERIFIED" },
  });
  revalidate(personId);
}

// Flag a profile as needing an update. Clears any prior verification so a stale
// sign-off cannot linger on a record someone has questioned. Audited.
export async function flagProfile(personId: string) {
  const ctx = await requireSession();
  if (!canValidateProfiles(ctx.roleName)) return;

  const person = await prisma.person.findFirst({
    where: { id: personId, deletedAt: null },
    select: { validationStatus: true },
  });
  if (!person) return;

  await prisma.person.update({
    where: { id: personId },
    data: {
      validationStatus: "NEEDS_UPDATE",
      validatedById: null,
      validatedByEntityId: null,
      validatedAt: null,
    },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "PersonValidation",
    resourceId: personId,
    before: { validationStatus: person.validationStatus },
    after: { validationStatus: "NEEDS_UPDATE" },
  });
  revalidate(personId);
}
