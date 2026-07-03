"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type {
  Gender,
  InteractionSubjectType,
  InteractionType,
  LocationType,
  OrgType,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { assertCanContribute, assertCanEdit } from "@/lib/access/guard";
import { writeAudit, toJsonSafe } from "@/lib/audit";
import { deriveIsCurrent, closeAffiliationData } from "./affiliations";

// ---- form parsing helpers ------------------------------------------------
function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() : "";
}
function optStr(fd: FormData, key: string): string | null {
  const s = str(fd, key);
  return s === "" ? null : s;
}
function reqDate(fd: FormData, key: string): Date {
  return new Date(str(fd, key));
}
function optDate(fd: FormData, key: string): Date | null {
  const s = str(fd, key);
  return s === "" ? null : new Date(s);
}
function idList(fd: FormData, key: string): string[] {
  return fd.getAll(key).filter((v): v is string => typeof v === "string" && v !== "");
}

function subjectPath(subjectType: InteractionSubjectType, subjectId: string): string {
  return subjectType === "PERSON"
    ? `/people/${subjectId}`
    : `/organizations/${subjectId}`;
}

// ---- Person --------------------------------------------------------------
export async function createPerson(formData: FormData) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) throw new Error("Forbidden");

  const person = await prisma.person.create({
    data: {
      fullName: str(formData, "fullName"),
      honorific: optStr(formData, "honorific"),
      gender: (optStr(formData, "gender") as Gender | null) ?? undefined,
      primaryEmail: optStr(formData, "primaryEmail"),
      phone: optStr(formData, "phone"),
      locationType: (str(formData, "locationType") || "LOCAL") as LocationType,
      country: optStr(formData, "country"),
      region: optStr(formData, "region"),
      bio: optStr(formData, "bio"),
      notes: optStr(formData, "notes"),
      createdById: ctx.userId,
      ownerEntityId: ctx.qfEntityId,
    },
  });

  const expertiseIds = idList(formData, "expertiseIds");
  if (expertiseIds.length) {
    await prisma.personExpertise.createMany({
      data: expertiseIds.map((expertiseId) => ({ personId: person.id, expertiseId })),
      skipDuplicates: true,
    });
  }

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Person",
    resourceId: person.id,
    after: toJsonSafe(person),
  });
  revalidatePath("/people");
  redirect(`/people/${person.id}`);
}

export async function updatePerson(id: string, formData: FormData) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "PERSON", id);

  const before = await prisma.person.findUnique({
    where: { id },
    include: { expertise: true },
  });
  if (!before) throw new Error("Not found");

  const person = await prisma.person.update({
    where: { id },
    data: {
      fullName: str(formData, "fullName"),
      honorific: optStr(formData, "honorific"),
      gender: (optStr(formData, "gender") as Gender | null) ?? null,
      primaryEmail: optStr(formData, "primaryEmail"),
      phone: optStr(formData, "phone"),
      locationType: (str(formData, "locationType") || "LOCAL") as LocationType,
      country: optStr(formData, "country"),
      region: optStr(formData, "region"),
      bio: optStr(formData, "bio"),
      notes: optStr(formData, "notes"),
    },
  });

  // Reconcile expertise: replace the set.
  const expertiseIds = idList(formData, "expertiseIds");
  await prisma.personExpertise.deleteMany({ where: { personId: id } });
  if (expertiseIds.length) {
    await prisma.personExpertise.createMany({
      data: expertiseIds.map((expertiseId) => ({ personId: id, expertiseId })),
      skipDuplicates: true,
    });
  }

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Person",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(person),
  });
  revalidatePath(`/people/${id}`);
  revalidatePath("/people");
  redirect(`/people/${id}`);
}

export async function updatePersonResume(id: string, formData: FormData) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "PERSON", id);

  const before = await prisma.person.findUnique({
    where: { id },
    select: { id: true, resume: true },
  });
  if (!before) throw new Error("Not found");

  const person = await prisma.person.update({
    where: { id },
    data: { resume: optStr(formData, "resume") },
    select: { id: true, resume: true },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Person",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(person),
  });
  revalidatePath(`/people/${id}`);
}

function normalizeLinkedin(raw: string | null): string | null {
  if (!raw) return null;
  const v = raw.trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return v;
  return `https://${v.replace(/^\/+/, "")}`;
}

export async function updatePersonMedia(id: string, formData: FormData) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "PERSON", id);

  const before = await prisma.person.findUnique({
    where: { id },
    select: { id: true, photoUrl: true, linkedinUrl: true },
  });
  if (!before) throw new Error("Not found");

  const linkedinUrl = normalizeLinkedin(optStr(formData, "linkedinUrl"));

  // Optional photo upload: resize to a square avatar and store as a data URL so
  // there's no external file storage to configure.
  let photoPatch: { photoUrl?: string | null } = {};
  const file = formData.get("photo");
  if (file instanceof File && file.size > 0) {
    if (file.size > 6 * 1024 * 1024) throw new Error("Image too large (max 6MB).");
    const sharp = (await import("sharp")).default;
    const buf = Buffer.from(await file.arrayBuffer());
    const out = await sharp(buf).rotate().resize(320, 320, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
    photoPatch = { photoUrl: `data:image/jpeg;base64,${out.toString("base64")}` };
  } else if (str(formData, "removePhoto") === "1") {
    photoPatch = { photoUrl: null };
  }

  const person = await prisma.person.update({
    where: { id },
    data: { linkedinUrl, ...photoPatch },
    select: { id: true, photoUrl: true, linkedinUrl: true },
  });

  // Keep the audit log lean — record whether a photo is set, not the bytes.
  const slim = (r: { photoUrl: string | null; linkedinUrl: string | null }) => ({
    photoUrl: r.photoUrl ? "[image]" : null,
    linkedinUrl: r.linkedinUrl,
  });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Person",
    resourceId: id,
    before: toJsonSafe(slim(before)),
    after: toJsonSafe(slim(person)),
  });
  revalidatePath(`/people/${id}`);
  revalidatePath("/people");
  revalidatePath("/directory");
}

export async function softDeletePerson(id: string) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "PERSON", id);
  await prisma.person.update({ where: { id }, data: { deletedAt: new Date() } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE",
    resourceType: "Person",
    resourceId: id,
  });
  revalidatePath("/people");
  redirect(`/people/${id}`);
}

export async function restorePerson(id: string) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "PERSON", id);
  await prisma.person.update({ where: { id }, data: { deletedAt: null } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Person",
    resourceId: id,
    after: { restored: true },
  });
  revalidatePath(`/people/${id}`);
  revalidatePath("/people");
}

// ---- Organization --------------------------------------------------------
export async function createOrganization(formData: FormData) {
  const ctx = await requireSession();
  if (!canEditProfiles(ctx.roleName)) throw new Error("Forbidden");

  const organization = await prisma.organization.create({
    data: {
      name: str(formData, "name"),
      type: (str(formData, "type") || "NGO") as OrgType,
      locationType: (str(formData, "locationType") || "LOCAL") as LocationType,
      country: optStr(formData, "country"),
      region: optStr(formData, "region"),
      website: optStr(formData, "website"),
      primaryContact: optStr(formData, "primaryContact"),
      description: optStr(formData, "description"),
      notes: optStr(formData, "notes"),
      createdById: ctx.userId,
      ownerEntityId: ctx.qfEntityId,
    },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Organization",
    resourceId: organization.id,
    after: toJsonSafe(organization),
  });
  revalidatePath("/organizations");
  redirect(`/organizations/${organization.id}`);
}

export async function updateOrganization(id: string, formData: FormData) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "ORGANIZATION", id);

  const before = await prisma.organization.findUnique({ where: { id } });
  if (!before) throw new Error("Not found");

  const organization = await prisma.organization.update({
    where: { id },
    data: {
      name: str(formData, "name"),
      type: (str(formData, "type") || "NGO") as OrgType,
      locationType: (str(formData, "locationType") || "LOCAL") as LocationType,
      country: optStr(formData, "country"),
      region: optStr(formData, "region"),
      website: optStr(formData, "website"),
      primaryContact: optStr(formData, "primaryContact"),
      description: optStr(formData, "description"),
      notes: optStr(formData, "notes"),
    },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Organization",
    resourceId: id,
    before: toJsonSafe(before),
    after: toJsonSafe(organization),
  });
  revalidatePath(`/organizations/${id}`);
  revalidatePath("/organizations");
  redirect(`/organizations/${id}`);
}

export async function softDeleteOrganization(id: string) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "ORGANIZATION", id);
  await prisma.organization.update({ where: { id }, data: { deletedAt: new Date() } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE",
    resourceType: "Organization",
    resourceId: id,
  });
  revalidatePath("/organizations");
  redirect(`/organizations/${id}`);
}

export async function restoreOrganization(id: string) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "ORGANIZATION", id);
  await prisma.organization.update({ where: { id }, data: { deletedAt: null } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Organization",
    resourceId: id,
    after: { restored: true },
  });
  revalidatePath(`/organizations/${id}`);
  revalidatePath("/organizations");
}

// ---- Affiliation (never deleted) -----------------------------------------
export async function addAffiliation(personId: string, formData: FormData) {
  const ctx = await requireSession();
  await assertCanEdit(ctx, "PERSON", personId);

  const endDate = optDate(formData, "endDate");
  const affiliation = await prisma.affiliation.create({
    data: {
      personId,
      organizationId: str(formData, "organizationId"),
      role: str(formData, "role"),
      startDate: reqDate(formData, "startDate"),
      endDate,
      isCurrent: deriveIsCurrent(endDate),
      notes: optStr(formData, "notes"),
    },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Affiliation",
    resourceId: affiliation.id,
    after: toJsonSafe(affiliation),
  });
  revalidatePath(`/people/${personId}`);
  revalidatePath(`/organizations/${affiliation.organizationId}`);
}

export async function closeAffiliation(affiliationId: string, formData: FormData) {
  const ctx = await requireSession();

  const before = await prisma.affiliation.findUnique({ where: { id: affiliationId } });
  if (!before) throw new Error("Not found");
  await assertCanEdit(ctx, "PERSON", before.personId);

  const endDate = optDate(formData, "endDate") ?? new Date();
  const affiliation = await prisma.affiliation.update({
    where: { id: affiliationId },
    data: closeAffiliationData(endDate),
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "Affiliation",
    resourceId: affiliationId,
    before: toJsonSafe(before),
    after: toJsonSafe(affiliation),
  });
  revalidatePath(`/people/${affiliation.personId}`);
  revalidatePath(`/organizations/${affiliation.organizationId}`);
}

// ---- Interaction ---------------------------------------------------------
export async function addInteraction(formData: FormData) {
  const ctx = await requireSession();

  const subjectType = str(formData, "subjectType") as InteractionSubjectType;
  const subjectId = str(formData, "subjectId");
  await assertCanContribute(ctx, subjectType, subjectId);

  const interaction = await prisma.interaction.create({
    data: {
      subjectType,
      subjectId,
      qfEntityId: ctx.qfEntityId,
      type: (str(formData, "type") || "OTHER") as InteractionType,
      title: str(formData, "title"),
      description: optStr(formData, "description"),
      startDate: reqDate(formData, "startDate"),
      endDate: optDate(formData, "endDate"),
      relatedTagIds: idList(formData, "relatedTagIds"),
      recordedById: ctx.userId,
    },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "CREATE",
    resourceType: "Interaction",
    resourceId: interaction.id,
    after: toJsonSafe(interaction),
  });
  revalidatePath(subjectPath(subjectType, subjectId));
}

export async function softDeleteInteraction(id: string) {
  const ctx = await requireSession();

  const existing = await prisma.interaction.findUnique({ where: { id } });
  if (!existing) throw new Error("Not found");
  await assertCanEdit(ctx, existing.subjectType, existing.subjectId);

  const before = await prisma.interaction.update({
    where: { id },
    data: { deletedAt: new Date() },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "DELETE",
    resourceType: "Interaction",
    resourceId: id,
  });
  revalidatePath(subjectPath(before.subjectType, before.subjectId));
}
