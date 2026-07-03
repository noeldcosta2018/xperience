"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ImportResolution, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireSession, type SessionContext } from "@/lib/auth/session";
import { canImport } from "@/lib/access/can";
import { writeAudit } from "@/lib/audit";
import { parseSpreadsheet } from "./parse";
import {
  SYSTEM_FIELDS,
  applyMapping,
  bestMatch,
  defaultResolution,
  validateRow,
  normalizeRow,
  type Mapping,
  type MappedRow,
} from "./mapping";

async function requireImporter(): Promise<SessionContext> {
  const ctx = await requireSession();
  if (!canImport(ctx.roleName)) throw new Error("Forbidden");
  return ctx;
}

function asRecord(json: Prisma.JsonValue | null): MappedRow {
  if (json && typeof json === "object" && !Array.isArray(json)) {
    const out: MappedRow = {};
    for (const [k, v] of Object.entries(json)) out[k] = v == null ? "" : String(v);
    return out;
  }
  return {};
}

// --- Step 1: upload + parse + stage ---------------------------------------
export async function createBatch(formData: FormData) {
  const ctx = await requireImporter();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) throw new Error("No file uploaded");

  const buffer = Buffer.from(await file.arrayBuffer());
  const { headers, rows } = await parseSpreadsheet(buffer, file.name);

  const source = formData.get("source");
  const batch = await prisma.importBatch.create({
    data: {
      fileName: file.name,
      mimeType: file.type || null,
      rawFile: buffer,
      source: typeof source === "string" && source.trim() ? source.trim() : null,
      status: "MAPPING",
      headers,
      rowCount: rows.length,
      uploadedById: ctx.userId,
    },
  });
  if (rows.length) {
    await prisma.importRow.createMany({
      data: rows.map((r) => ({ batchId: batch.id, rawData: r as Prisma.InputJsonValue })),
    });
  }

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "IMPORT",
    resourceType: "ImportBatch",
    resourceId: batch.id,
    after: { fileName: file.name, rowCount: rows.length, step: "uploaded" },
  });
  redirect(`/import/${batch.id}`);
}

// --- Step 2: map columns ---------------------------------------------------
export async function saveMapping(batchId: string, formData: FormData) {
  const ctx = await requireImporter();
  const mapping: Mapping = {};
  for (const f of SYSTEM_FIELDS) {
    const header = formData.get(`map_${f.key}`);
    if (typeof header === "string" && header) mapping[f.key] = header;
  }

  const rows = await prisma.importRow.findMany({ where: { batchId } });
  for (const row of rows) {
    const mapped = applyMapping(asRecord(row.rawData), mapping);
    await prisma.importRow.update({
      where: { id: row.id },
      data: { mappedData: mapped as Prisma.InputJsonValue },
    });
  }
  await prisma.importBatch.update({
    where: { id: batchId },
    data: { mapping: mapping as Prisma.InputJsonValue, status: "VALIDATING" },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "IMPORT",
    resourceType: "ImportBatch",
    resourceId: batchId,
    after: { step: "mapped", mapping },
  });
  revalidatePath(`/import/${batchId}`);
}

// --- Step 3: validate + match/dedupe --------------------------------------
export async function analyzeBatch(batchId: string) {
  const ctx = await requireImporter();
  const rows = await prisma.importRow.findMany({ where: { batchId } });
  const existing = await prisma.person.findMany({
    where: { deletedAt: null },
    select: { id: true, fullName: true, primaryEmail: true },
    take: 2000,
  });

  let matched = 0;
  let created = 0;
  for (const row of rows) {
    const mapped = asRecord(row.mappedData);
    const error = validateRow(mapped);
    const match = bestMatch(mapped, existing);
    const resolution = defaultResolution(error, match);
    if (match) matched++;
    if (resolution === "CREATE_NEW") created++;
    await prisma.importRow.update({
      where: { id: row.id },
      data: {
        error,
        matchCandidateId: match?.id ?? null,
        matchConfidence: match?.confidence ?? null,
        resolution,
      },
    });
  }

  await prisma.importBatch.update({
    where: { id: batchId },
    data: {
      status: "READY",
      matchedCount: matched,
      newCount: created,
      duplicateCount: matched,
    },
  });

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "IMPORT",
    resourceType: "ImportBatch",
    resourceId: batchId,
    after: { step: "analyzed", matched, created },
  });
  revalidatePath(`/import/${batchId}`);
}

// --- Step 4: per-row human resolve ----------------------------------------
export async function setRowResolution(rowId: string, batchId: string, formData: FormData) {
  await requireImporter();
  const resolution = String(formData.get("resolution") ?? "PENDING") as ImportResolution;
  await prisma.importRow.update({ where: { id: rowId }, data: { resolution } });
  revalidatePath(`/import/${batchId}`);
}

// --- Step 5: commit --------------------------------------------------------
export async function commitBatch(batchId: string) {
  const ctx = await requireImporter();
  const rows = await prisma.importRow.findMany({ where: { batchId } });

  for (const row of rows) {
    const mapped = normalizeRow(asRecord(row.mappedData));
    if (row.resolution === "SKIP") continue;

    if (row.resolution === "LINK" && row.matchCandidateId) {
      const person = await prisma.person.findUnique({ where: { id: row.matchCandidateId } });
      if (!person) continue;
      // Fill only blank fields; never overwrite existing data.
      const data: Prisma.PersonUpdateInput = {};
      if (!person.primaryEmail && mapped.primaryEmail) data.primaryEmail = mapped.primaryEmail;
      if (!person.phone && mapped.phone) data.phone = mapped.phone;
      if (!person.honorific && mapped.honorific) data.honorific = mapped.honorific;
      if (!person.country && mapped.country) data.country = mapped.country;
      if (!person.region && mapped.region) data.region = mapped.region;
      if (!person.linkedinUrl && mapped.linkedinUrl) data.linkedinUrl = mapped.linkedinUrl;
      if (!person.bio && mapped.bio) data.bio = mapped.bio;
      if (Object.keys(data).length) {
        await prisma.person.update({ where: { id: person.id }, data });
        // Per-mutation audit trail (CLAUDE.md): trace each linked person.
        await writeAudit({
          userId: ctx.userId,
          qfEntityId: ctx.qfEntityId,
          action: "UPDATE",
          resourceType: "Person",
          resourceId: person.id,
          after: { via: "import", batchId },
        });
      }
    } else if (row.resolution === "CREATE_NEW" && mapped.fullName) {
      const created = await prisma.person.create({
        data: {
          fullName: mapped.fullName,
          honorific: mapped.honorific ?? null,
          primaryEmail: mapped.primaryEmail ?? null,
          phone: mapped.phone ?? null,
          country: mapped.country ?? null,
          region: mapped.region ?? null,
          linkedinUrl: mapped.linkedinUrl ?? null,
          bio: mapped.bio ?? null,
          locationType: mapped.locationType === "INTERNATIONAL" ? "INTERNATIONAL" : "LOCAL",
          createdById: ctx.userId,
          ownerEntityId: ctx.qfEntityId,
        },
      });
      await writeAudit({
        userId: ctx.userId,
        qfEntityId: ctx.qfEntityId,
        action: "CREATE",
        resourceType: "Person",
        resourceId: created.id,
        after: { via: "import", batchId },
      });
    }
  }

  await prisma.importBatch.update({ where: { id: batchId }, data: { status: "COMMITTED" } });
  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "IMPORT",
    resourceType: "ImportBatch",
    resourceId: batchId,
    after: { step: "committed", rows: rows.length },
  });
  revalidatePath(`/import/${batchId}`);
  revalidatePath("/import");
}
