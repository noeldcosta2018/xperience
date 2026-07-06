import { prisma } from "@/lib/db/prisma";
import { visiblePersonWhere, type Viewer } from "@/lib/access/visibility";

// Governance overview: per-entity focal person + SLA, and a data-quality
// snapshot. Super admin sees every entity and the whole directory; an entity
// admin sees only its own entity row and its own visible experts.
export async function getGovernanceOverview(viewer?: Viewer) {
  const isSuper = !viewer || viewer.roleName === "SUPER_ADMIN";
  const entityWhere = isSuper ? {} : { id: viewer.qfEntityId };
  const userWhere = isSuper
    ? { status: "ACTIVE" as const }
    : { status: "ACTIVE" as const, qfEntityId: viewer.qfEntityId };
  const [entities, users, people] = await Promise.all([
    prisma.qFEntity.findMany({ where: entityWhere, orderBy: { name: "asc" } }),
    prisma.user.findMany({
      where: userWhere,
      select: { id: true, name: true, qfEntityId: true },
      orderBy: { name: "asc" },
    }),
    prisma.person.findMany({
      where: { deletedAt: null, ...(await visiblePersonWhere(viewer)) },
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
