import { prisma } from "@/lib/db/prisma";

// Governance overview: per-entity focal person + SLA, and a directory-wide
// data-quality snapshot.
export async function getGovernanceOverview() {
  const [entities, users, people] = await Promise.all([
    prisma.qFEntity.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, qfEntityId: true },
      orderBy: { name: "asc" },
    }),
    prisma.person.findMany({
      where: { deletedAt: null },
      select: {
        primaryEmail: true,
        phone: true,
        affiliations: { where: { isCurrent: true }, select: { id: true }, take: 1 },
      },
    }),
  ]);

  const userName = new Map(users.map((u) => [u.id, u.name]));
  const entityRows = entities.map((e) => ({
    id: e.id,
    name: e.name,
    focalUserId: e.focalUserId,
    focalUserName: e.focalUserId ? (userName.get(e.focalUserId) ?? null) : null,
    slaDays: e.dataQualitySlaDays,
    users: users.filter((u) => u.qfEntityId === e.id).map((u) => ({ id: u.id, name: u.name })),
  }));

  const total = people.length;
  const missingEmail = people.filter((p) => !p.primaryEmail).length;
  const missingPhone = people.filter((p) => !p.phone).length;
  const noAffiliation = people.filter((p) => p.affiliations.length === 0).length;
  const complete = people.filter(
    (p) => p.primaryEmail && p.phone && p.affiliations.length > 0,
  ).length;
  const completeness = total ? Math.round((complete / total) * 100) : 0;

  return {
    entities: entityRows,
    quality: { total, missingEmail, missingPhone, noAffiliation, completeness },
  };
}
