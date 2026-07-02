import { prisma } from "@/lib/db/prisma";

// Positions are shared: everyone sees all of them (decision #3).
export async function listPositions() {
  return prisma.position.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      qfEntity: { select: { id: true, name: true } },
      _count: { select: { mappings: true } },
    },
  });
}

export async function getPosition(id: string) {
  return prisma.position.findUnique({
    where: { id },
    include: {
      qfEntity: { select: { id: true, name: true } },
      mappings: {
        include: {
          person: {
            select: {
              id: true,
              fullName: true,
              honorific: true,
              gender: true,
              affiliations: {
                where: { isCurrent: true },
                include: { organization: { select: { name: true } } },
                take: 1,
              },
            },
          },
          status: true,
        },
        orderBy: { mappedAt: "asc" },
      },
    },
  });
}

export async function listActiveMappingStatuses() {
  return prisma.mappingStatus.findMany({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });
}

// People already mapped to a position (to mark them in the map/suggest panels).
export async function listMappedPersonIds(positionId: string) {
  const rows = await prisma.positionMapping.findMany({
    where: { positionId },
    select: { personId: true },
  });
  return rows.map((r) => r.personId);
}
