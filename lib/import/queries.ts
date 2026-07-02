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
export async function getBatch(id: string) {
  return prisma.importBatch.findUnique({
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
}
