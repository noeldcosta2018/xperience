import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

export type CatalogEntry = {
  id: string;
  fullName: string;
  honorific: string | null;
  region: string | null;
  locationType: string;
  expertise: string[];
  linked: boolean;
  requested: boolean;
};

// The limited catalog: every active expert, minimal fields only (name,
// honorific, region, location, expertise). No contact, bio, or history. Marks
// which experts the viewer's entity already has linked, or has pending.
export async function listCatalog(entityId: string, q?: string): Promise<CatalogEntry[]> {
  const term = (q ?? "").trim();
  const where: Prisma.PersonWhereInput = { deletedAt: null, status: "ACTIVE" };
  if (term) {
    where.OR = [
      { fullName: { contains: term, mode: "insensitive" } },
      { region: { contains: term, mode: "insensitive" } },
      { expertise: { some: { expertise: { name: { contains: term, mode: "insensitive" } } } } },
      { inferredSkills: { some: { name: { contains: term, mode: "insensitive" } } } },
    ];
  }
  const people = await prisma.person.findMany({
    where,
    take: 60,
    orderBy: { fullName: "asc" },
    select: {
      id: true,
      fullName: true,
      honorific: true,
      region: true,
      locationType: true,
      expertise: { select: { expertise: { select: { name: true } } } },
    },
  });
  const ids = people.map((p) => p.id);
  const [links, reqs] = await Promise.all([
    prisma.personEntity.findMany({ where: { entityId, personId: { in: ids } }, select: { personId: true } }),
    prisma.expertRequest.findMany({
      where: { entityId, status: "PENDING", personId: { in: ids } },
      select: { personId: true },
    }),
  ]);
  const linked = new Set(links.map((l) => l.personId));
  const pending = new Set(reqs.map((r) => r.personId));
  return people.map((p) => ({
    id: p.id,
    fullName: p.fullName,
    honorific: p.honorific,
    region: p.region,
    locationType: p.locationType,
    expertise: p.expertise.map((e) => e.expertise.name),
    linked: linked.has(p.id),
    requested: pending.has(p.id),
  }));
}

// Pending requests for the approval queue (Qatar Foundation / super admin).
export async function listPendingRequests() {
  const reqs = await prisma.expertRequest.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: {
      person: { select: { id: true, fullName: true, honorific: true } },
      entity: { select: { name: true } },
    },
  });
  const userIds = [...new Set(reqs.map((r) => r.requestedById))];
  const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } });
  const nameById = new Map(users.map((u) => [u.id, u.name]));
  return reqs.map((r) => ({
    id: r.id,
    personId: r.person.id,
    personName: `${r.person.honorific ? r.person.honorific + " " : ""}${r.person.fullName}`,
    entityName: r.entity.name,
    note: r.note,
    requestedBy: nameById.get(r.requestedById) ?? "",
    createdAt: r.createdAt,
  }));
}

export async function countPendingRequests(): Promise<number> {
  return prisma.expertRequest.count({ where: { status: "PENDING" } });
}
