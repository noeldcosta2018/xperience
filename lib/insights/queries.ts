import { prisma } from "@/lib/db/prisma";
import { scorePerson } from "@/lib/validation/score";
import { listThemes } from "@/lib/themes/queries";

export type NamedCount = { name: string; count: number };
export type MonthPoint = { ym: string; count: number };

export type OperationalAnalytics = {
  directory: {
    people: number;
    organizations: number;
    verified: number;
    verifiedPct: number;
    openToEngage: number;
  };
  engagement: {
    total: number;
    months: MonthPoint[]; // last 12 months, oldest first
    byType: NamedCount[];
  };
  coverage: {
    local: number;
    international: number;
    topRegions: NamedCount[];
    topThemes: NamedCount[];
    topExpertise: NamedCount[];
  };
  succession: {
    openPositions: number;
    candidatesMapped: number;
    byStage: NamedCount[];
  };
  quality: {
    avgCompleteness: number;
    verifiedPct: number;
  };
  attention: {
    unverified: number;
    needsUpdate: number;
    missingContact: number;
    openPositions: number;
  };
};

// Build the last-12-month buckets (oldest first) keyed YYYY-MM.
function last12Months(): MonthPoint[] {
  const now = new Date();
  const out: MonthPoint[] = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    out.push({ ym, count: 0 });
  }
  return out;
}

// The operational analytics that power the Insights page and the executive
// briefing. One read of the shared directory, aggregated for leadership.
export async function getOperationalAnalytics(): Promise<OperationalAnalytics> {
  const [people, organizations, interactions, openPositions, mappingRows, mappingStatuses, expertiseGroups, themes] =
    await Promise.all([
      prisma.person.findMany({
        where: { deletedAt: null, status: "ACTIVE" },
        select: {
          primaryEmail: true,
          phone: true,
          bio: true,
          linkedinUrl: true,
          country: true,
          region: true,
          locationType: true,
          openToEngage: true,
          validationStatus: true,
          affiliations: { where: { isCurrent: true }, select: { id: true }, take: 1 },
          expertise: { select: { id: true }, take: 1 },
        },
      }),
      prisma.organization.count({ where: { deletedAt: null } }),
      prisma.interaction.findMany({
        where: { deletedAt: null },
        select: { startDate: true, type: true },
      }),
      prisma.position.count({ where: { status: "OPEN" } }),
      prisma.positionMapping.groupBy({ by: ["statusId"], _count: { _all: true } }),
      prisma.mappingStatus.findMany({ select: { id: true, name: true, order: true } }),
      prisma.personExpertise.groupBy({ by: ["expertiseId"], _count: { _all: true } }),
      listThemes(),
    ]);

  // Directory
  const peopleTotal = people.length;
  const verified = people.filter((p) => p.validationStatus === "VERIFIED").length;
  const openToEngage = people.filter((p) => p.openToEngage).length;
  const verifiedPct = peopleTotal ? Math.round((verified / peopleTotal) * 100) : 0;

  // Coverage: location + regions
  const local = people.filter((p) => p.locationType === "LOCAL").length;
  const international = peopleTotal - local;
  const regionMap = new Map<string, number>();
  for (const p of people) {
    if (p.region) regionMap.set(p.region, (regionMap.get(p.region) ?? 0) + 1);
  }
  const topRegions = [...regionMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Completeness
  const avgCompleteness = peopleTotal
    ? Math.round(
        people.reduce(
          (s, p) =>
            s +
            scorePerson({
              primaryEmail: p.primaryEmail,
              phone: p.phone,
              bio: p.bio,
              linkedinUrl: p.linkedinUrl,
              country: p.country,
              hasCurrentAffiliation: p.affiliations.length > 0,
              hasExpertise: p.expertise.length > 0,
            }).score,
          0,
        ) / peopleTotal,
      )
    : 0;

  // Engagement: monthly + by type
  const months = last12Months();
  const monthIndex = new Map(months.map((m, i) => [m.ym, i]));
  const typeMap = new Map<string, number>();
  for (const it of interactions) {
    const d = new Date(it.startDate);
    const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    const idx = monthIndex.get(ym);
    if (idx !== undefined) months[idx].count += 1;
    typeMap.set(it.type, (typeMap.get(it.type) ?? 0) + 1);
  }
  const byType = [...typeMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  // Themes (reuse the theme cards, ranked by tagged people)
  const topThemes = themes
    .map((th) => ({ name: th.name, count: th.people + th.orgs }))
    .filter((th) => th.count > 0)
    .slice(0, 6);

  // Expertise
  const expIds = expertiseGroups.map((g) => g.expertiseId);
  const expNames = expIds.length
    ? await prisma.expertise.findMany({ where: { id: { in: expIds } }, select: { id: true, name: true } })
    : [];
  const expName = new Map(expNames.map((e) => [e.id, e.name]));
  const topExpertise = expertiseGroups
    .map((g) => ({ name: expName.get(g.expertiseId) ?? "—", count: g._count._all }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // Succession: candidates mapped + by stage
  const statusName = new Map(mappingStatuses.map((s) => [s.id, s.name]));
  const statusOrder = new Map(mappingStatuses.map((s) => [s.id, s.order]));
  const candidatesMapped = mappingRows.reduce((s, r) => s + r._count._all, 0);
  const byStage = mappingRows
    .map((r) => ({ name: statusName.get(r.statusId) ?? "—", count: r._count._all, order: statusOrder.get(r.statusId) ?? 0 }))
    .sort((a, b) => a.order - b.order)
    .map(({ name, count }) => ({ name, count }));

  // Attention numbers
  const unverified = people.filter((p) => p.validationStatus === "UNVERIFIED").length;
  const needsUpdate = people.filter((p) => p.validationStatus === "NEEDS_UPDATE").length;
  const missingContact = people.filter((p) => !p.primaryEmail).length;

  return {
    directory: { people: peopleTotal, organizations, verified, verifiedPct, openToEngage },
    engagement: { total: interactions.length, months, byType },
    coverage: { local, international, topRegions, topThemes, topExpertise },
    succession: { openPositions, candidatesMapped, byStage },
    quality: { avgCompleteness, verifiedPct },
    attention: { unverified, needsUpdate, missingContact, openPositions },
  };
}
