import { prisma } from "@/lib/db/prisma";

export async function listBatches() {
  return prisma.importBatch.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      fileName: true,
      source: true,
      status: true,
      rowCount: true,
      matchedCount: true,
      newCount: true,
      createdAt: true,
    },
  });
}

// Excludes the raw file bytes (kept in the DB but not needed for the wizard UI).
// Resolves each row's match candidate to a name + owning entity so the wizard
// can show that a row links to an existing profile, including one another QF
// entity already added (the directory is shared across entities).
export async function getBatch(id: string) {
  const batch = await prisma.importBatch.findUnique({
    where: { id },
    select: {
      id: true,
      fileName: true,
      source: true,
      status: true,
      headers: true,
      mapping: true,
      rowCount: true,
      matchedCount: true,
      newCount: true,
      duplicateCount: true,
      createdAt: true,
      rows: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          rawData: true,
          mappedData: true,
          error: true,
          matchCandidateId: true,
          matchConfidence: true,
          resolution: true,
        },
      },
    },
  });
  if (!batch) return null;

  const candidateIds = [
    ...new Set(batch.rows.map((r) => r.matchCandidateId).filter((v): v is string => !!v)),
  ];
  const candidates = candidateIds.length
    ? await prisma.person.findMany({
        where: { id: { in: candidateIds } },
        select: { id: true, fullName: true, ownerEntityId: true },
      })
    : [];
  const entityIds = [...new Set(candidates.map((c) => c.ownerEntityId).filter((v): v is string => !!v))];
  const entities = entityIds.length
    ? await prisma.qFEntity.findMany({ where: { id: { in: entityIds } }, select: { id: true, name: true } })
    : [];
  const entityName = new Map(entities.map((e) => [e.id, e.name]));
  const candMap = new Map(
    candidates.map((c) => [
      c.id,
      { name: c.fullName, entityName: c.ownerEntityId ? (entityName.get(c.ownerEntityId) ?? null) : null },
    ]),
  );

  return {
    ...batch,
    rows: batch.rows.map((r) => ({
      ...r,
      match: r.matchCandidateId ? (candMap.get(r.matchCandidateId) ?? null) : null,
    })),
  };
}
