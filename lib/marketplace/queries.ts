import { prisma } from "@/lib/db/prisma";

// Opportunities list for the marketplace board.
export async function listOpportunities() {
  const rows = await prisma.opportunity.findMany({
    where: { deletedAt: null },
    include: {
      qfEntity: { select: { name: true } },
      expertise: { include: { expertise: { select: { name: true } } } },
      _count: { select: { matches: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((o) => ({
    id: o.id,
    title: o.title,
    type: o.type,
    status: o.status,
    commitment: o.commitment,
    entityName: o.qfEntity.name,
    expertise: o.expertise.map((e) => e.expertise.name),
    matchCount: o._count.matches,
    createdAt: o.createdAt,
  }));
}

// A single opportunity with its ranked candidate matches.
export async function getOpportunity(id: string) {
  const o = await prisma.opportunity.findFirst({
    where: { id, deletedAt: null },
    include: {
      qfEntity: { select: { id: true, name: true } },
      expertise: { include: { expertise: { select: { id: true, name: true } } } },
      matches: {
        include: {
          person: {
            select: {
              id: true,
              fullName: true,
              honorific: true,
              primaryEmail: true,
              phone: true,
              linkedinUrl: true,
              openToEngage: true,
              validationStatus: true,
              region: true,
              country: true,
            },
          },
        },
        orderBy: [{ score: "desc" }, { createdAt: "asc" }],
      },
    },
  });
  if (!o) return null;
  return o;
}

// Expertise options for the opportunity create form.
export async function listExpertiseOptions() {
  return prisma.expertise.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
}
