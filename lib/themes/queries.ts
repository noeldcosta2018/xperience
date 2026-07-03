import { prisma } from "@/lib/db/prisma";

// A "theme" is a tag in the Strategic Initiative or Theme categories. These
// power the thematic-area dashboards (R2 Intelligence).
const THEME_CATEGORIES = ["Strategic Initiative", "Theme"];

export type ThemeCard = {
  id: string;
  name: string;
  category: string;
  people: number;
  orgs: number;
};

export async function listThemes(): Promise<ThemeCard[]> {
  const cats = await prisma.tagCategory.findMany({
    where: { name: { in: THEME_CATEGORIES }, archived: false },
    include: { tags: { where: { archived: false }, select: { id: true, name: true } } },
  });
  const tags = cats.flatMap((c) => c.tags.map((t) => ({ id: t.id, name: t.name, category: c.name })));
  if (!tags.length) return [];

  const grouped = await prisma.tagAssignment.groupBy({
    by: ["tagId", "subjectType"],
    where: { tagId: { in: tags.map((t) => t.id) } },
    _count: { _all: true },
  });
  const counts = new Map<string, { people: number; orgs: number }>();
  for (const g of grouped) {
    const cur = counts.get(g.tagId) ?? { people: 0, orgs: 0 };
    if (g.subjectType === "PERSON") cur.people += g._count._all;
    else cur.orgs += g._count._all;
    counts.set(g.tagId, cur);
  }

  return tags
    .map((t) => ({
      id: t.id,
      name: t.name,
      category: t.category,
      people: counts.get(t.id)?.people ?? 0,
      orgs: counts.get(t.id)?.orgs ?? 0,
    }))
    .sort((a, b) => b.people - a.people);
}

export type ThemeDashboard = Awaited<ReturnType<typeof getThemeDashboard>>;

export async function getThemeDashboard(tagId: string) {
  const tag = await prisma.tag.findUnique({ where: { id: tagId }, include: { category: true } });
  if (!tag) return null;

  const [personRows, orgCount] = await Promise.all([
    prisma.tagAssignment.findMany({
      where: { tagId, subjectType: "PERSON" },
      select: { subjectId: true },
    }),
    prisma.tagAssignment.count({ where: { tagId, subjectType: "ORGANIZATION" } }),
  ]);
  const personIds = [...new Set(personRows.map((r) => r.subjectId))];

  const [people, interactions] = await Promise.all([
    personIds.length
      ? prisma.person.findMany({
          where: { id: { in: personIds }, deletedAt: null },
          include: {
            affiliations: {
              where: { isCurrent: true },
              include: { organization: { select: { name: true } } },
              take: 1,
            },
            expertise: { include: { expertise: { select: { name: true } } } },
          },
          take: 300,
        })
      : [],
    personIds.length
      ? prisma.interaction.count({
          where: { subjectType: "PERSON", subjectId: { in: personIds }, deletedAt: null },
        })
      : 0,
  ]);

  const expCount = new Map<string, number>();
  for (const p of people) {
    for (const pe of p.expertise) {
      expCount.set(pe.expertise.name, (expCount.get(pe.expertise.name) ?? 0) + 1);
    }
  }
  const topExpertise = [...expCount.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const localCount = people.filter((p) => p.locationType === "LOCAL").length;
  const topPeople = [...people]
    .sort((a, b) => b.engagementCount + b.publicationCount - (a.engagementCount + a.publicationCount))
    .slice(0, 8)
    .map((p) => ({
      id: p.id,
      fullName: p.fullName,
      honorific: p.honorific,
      gender: p.gender,
      photoUrl: p.photoUrl,
      role: p.affiliations[0]?.role ?? null,
      org: p.affiliations[0]?.organization.name ?? null,
    }));

  return {
    id: tag.id,
    name: tag.name,
    category: tag.category.name,
    peopleCount: people.length,
    orgCount,
    interactions,
    localCount,
    intlCount: people.length - localCount,
    topExpertise,
    topPeople,
  };
}
