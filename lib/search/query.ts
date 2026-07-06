import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { hasPeopleOnlyFilters, type SearchFilters } from "./params";
import { visiblePersonSqlForP, type Viewer } from "@/lib/access/visibility";

const LIMIT = 50;

// Order hydrated rows to match the ranked id order from the raw query.
function reorder<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const pos = new Map(ids.map((id, i) => [id, i]));
  return [...rows].sort((a, b) => (pos.get(a.id) ?? 0) - (pos.get(b.id) ?? 0));
}

// Full-text (tsvector) + fuzzy (pg_trgm) with composable EXISTS filters. All
// user input is bound as parameters via Prisma.sql — never interpolated.
async function searchPeopleIds(f: SearchFilters, viewer?: Viewer): Promise<string[]> {
  const conds: Prisma.Sql[] = [Prisma.sql`p."deletedAt" IS NULL`];

  // Entity-scoped visibility: a non-super-admin only sees experts linked to
  // their entity (or opened to it by an access grant).
  const vis = visiblePersonSqlForP(viewer);
  if (vis) conds.push(vis);

  if (f.q) {
    conds.push(
      Prisma.sql`(p."searchVector" @@ websearch_to_tsquery('simple', ${f.q}) OR p."fullName" % ${f.q})`,
    );
  }
  if (f.region) conds.push(Prisma.sql`p."region" ILIKE ${"%" + f.region + "%"}`);
  if (f.locationType) {
    conds.push(Prisma.sql`p."locationType" = ${f.locationType}::"LocationType"`);
  }
  if (f.expertiseIds.length) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "PersonExpertise" pe WHERE pe."personId" = p.id AND pe."expertiseId" IN (${Prisma.join(f.expertiseIds)}))`,
    );
  }
  if (f.tagIds.length) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "TagAssignment" ta WHERE ta."subjectType" = 'PERSON' AND ta."subjectId" = p.id AND ta."tagId" IN (${Prisma.join(f.tagIds)}))`,
    );
  }
  if (f.categoryIds.length) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "TagAssignment" ta JOIN "Tag" t ON t.id = ta."tagId" WHERE ta."subjectType" = 'PERSON' AND ta."subjectId" = p.id AND t."categoryId" IN (${Prisma.join(f.categoryIds)}))`,
    );
  }
  if (f.currentAffiliation) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "Affiliation" a WHERE a."personId" = p.id AND a."isCurrent" = true)`,
    );
  }
  if (f.qfInvolvement) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "Interaction" i WHERE i."subjectType" = 'PERSON' AND i."subjectId" = p.id AND i."deletedAt" IS NULL)`,
    );
  }

  const rank = f.q
    ? Prisma.sql`ts_rank(p."searchVector", websearch_to_tsquery('simple', ${f.q}))`
    : Prisma.sql`0`;

  const rows = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT p.id, ${rank} AS rank
    FROM "Person" p
    WHERE ${Prisma.join(conds, " AND ")}
    ORDER BY rank DESC, p."updatedAt" DESC
    LIMIT ${LIMIT}
  `);
  return rows.map((r) => r.id);
}

async function searchOrgIds(f: SearchFilters): Promise<string[]> {
  // Expertise / current-affiliation are people-only concepts; if set, no org
  // should match.
  if (hasPeopleOnlyFilters(f)) return [];

  const conds: Prisma.Sql[] = [Prisma.sql`o."deletedAt" IS NULL`];

  if (f.q) {
    conds.push(
      Prisma.sql`(o."searchVector" @@ websearch_to_tsquery('simple', ${f.q}) OR o."name" % ${f.q})`,
    );
  }
  if (f.region) conds.push(Prisma.sql`o."region" ILIKE ${"%" + f.region + "%"}`);
  if (f.locationType) {
    conds.push(Prisma.sql`o."locationType" = ${f.locationType}::"LocationType"`);
  }
  if (f.orgTypes.length) {
    conds.push(
      Prisma.sql`o."type" IN (${Prisma.join(f.orgTypes.map((t) => Prisma.sql`${t}::"OrgType"`))})`,
    );
  }
  if (f.tagIds.length) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "TagAssignment" ta WHERE ta."subjectType" = 'ORGANIZATION' AND ta."subjectId" = o.id AND ta."tagId" IN (${Prisma.join(f.tagIds)}))`,
    );
  }
  if (f.categoryIds.length) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "TagAssignment" ta JOIN "Tag" t ON t.id = ta."tagId" WHERE ta."subjectType" = 'ORGANIZATION' AND ta."subjectId" = o.id AND t."categoryId" IN (${Prisma.join(f.categoryIds)}))`,
    );
  }
  if (f.qfInvolvement) {
    conds.push(
      Prisma.sql`EXISTS (SELECT 1 FROM "Interaction" i WHERE i."subjectType" = 'ORGANIZATION' AND i."subjectId" = o.id AND i."deletedAt" IS NULL)`,
    );
  }

  const rank = f.q
    ? Prisma.sql`ts_rank(o."searchVector", websearch_to_tsquery('simple', ${f.q}))`
    : Prisma.sql`0`;

  const rows = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT o.id, ${rank} AS rank
    FROM "Organization" o
    WHERE ${Prisma.join(conds, " AND ")}
    ORDER BY rank DESC, o."updatedAt" DESC
    LIMIT ${LIMIT}
  `);
  return rows.map((r) => r.id);
}

async function hydratePeople(ids: string[]) {
  if (!ids.length) return [];
  const rows = await prisma.person.findMany({
    where: { id: { in: ids } },
    include: {
      affiliations: { where: { isCurrent: true }, include: { organization: true }, take: 1 },
      expertise: { include: { expertise: true } },
    },
  });
  return reorder(rows, ids);
}

async function hydrateOrgs(ids: string[]) {
  if (!ids.length) return [];
  const rows = await prisma.organization.findMany({ where: { id: { in: ids } } });
  return reorder(rows, ids);
}

export type SearchResults = {
  people: Awaited<ReturnType<typeof hydratePeople>>;
  organizations: Awaited<ReturnType<typeof hydrateOrgs>>;
  counts: { people: number; organizations: number };
};

export async function searchDirectory(f: SearchFilters, viewer?: Viewer): Promise<SearchResults> {
  const runPeople = f.scope === "all" || f.scope === "people";
  const runOrgs = f.scope === "all" || f.scope === "orgs";

  const [peopleIds, orgIds] = await Promise.all([
    runPeople ? searchPeopleIds(f, viewer) : Promise.resolve<string[]>([]),
    runOrgs ? searchOrgIds(f) : Promise.resolve<string[]>([]),
  ]);

  const [people, organizations] = await Promise.all([
    hydratePeople(peopleIds),
    hydrateOrgs(orgIds),
  ]);

  return {
    people,
    organizations,
    counts: { people: people.length, organizations: organizations.length },
  };
}
