import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { activeFilter } from "./constants";
import { sortAffiliationsNewestFirst } from "./affiliations";
import { buildPersonTimelines } from "./timelines";
import { visiblePersonWhere, type Viewer } from "@/lib/access/visibility";

// A person profile: the record + expertise, plus its TWO separate histories
// (affiliations and QF interactions) fetched independently. Returns the person
// even if soft-deleted so the profile page can show an Archived banner.
export async function getPerson(id: string) {
  const person = await prisma.person.findUnique({
    where: { id },
    include: {
      affiliations: { include: { organization: true } },
      expertise: { include: { expertise: true } },
      inferredSkills: { orderBy: { confidence: "desc" } },
      entityLinks: { include: { entity: { select: { id: true, name: true } } } },
    },
  });
  if (!person) return null;

  const interactions = await prisma.interaction.findMany({
    where: { subjectType: "PERSON", subjectId: id, ...activeFilter },
    orderBy: { startDate: "desc" },
  });

  const tags = await prisma.tagAssignment.findMany({
    where: { subjectType: "PERSON", subjectId: id },
    include: { tag: { include: { category: true } } },
  });

  const grants = await prisma.accessGrant.findMany({
    where: { resourceType: "PERSON", resourceId: id },
  });

  // Build the two parallel histories as separate lists (never merged).
  const timelines = buildPersonTimelines(
    sortAffiliationsNewestFirst(person.affiliations),
    interactions,
  );
  return { person, ...timelines, tags, grants };
}

// An organization profile: the record + EVERYONE ever affiliated (past and
// present) and QF interactions with the org.
export async function getOrganization(id: string, viewer?: Viewer) {
  // Only show affiliations to experts this viewer may see. Organizations stay
  // shared, but their people list is entity-scoped like the rest of the directory.
  const personWhere = await visiblePersonWhere(viewer);
  const organization = await prisma.organization.findUnique({
    where: { id },
    include: {
      affiliations: { where: { person: personWhere }, include: { person: true } },
    },
  });
  if (!organization) return null;

  const interactions = await prisma.interaction.findMany({
    where: { subjectType: "ORGANIZATION", subjectId: id, ...activeFilter },
    orderBy: { startDate: "desc" },
  });

  const tags = await prisma.tagAssignment.findMany({
    where: { subjectType: "ORGANIZATION", subjectId: id },
    include: { tag: { include: { category: true } } },
  });

  const grants = await prisma.accessGrant.findMany({
    where: { resourceType: "ORGANIZATION", resourceId: id },
  });

  return { organization, affiliations: organization.affiliations, interactions, tags, grants };
}

export async function listPeople(viewer?: Viewer) {
  return prisma.person.findMany({
    where: { ...activeFilter, ...(await visiblePersonWhere(viewer)) },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: {
      affiliations: {
        where: { isCurrent: true },
        include: { organization: true },
        take: 1,
      },
    },
  });
}

// The unified People directory. Merges the old catalogue into People: EVERY
// active expert appears, but the viewer only sees the full record for the ones
// their entity is entitled to (linked or granted, or all for SUPER_ADMIN). The
// rest appear in limited form (name, region, expertise) and can be requested.
export type PeopleEntry = {
  id: string;
  fullName: string;
  honorific: string | null;
  region: string | null;
  locationType: string;
  gender: string | null;
  expertise: string[];
  visible: boolean;
  linked: boolean;
  requested: boolean;
  current: { role: string; org: string } | null;
};

export async function listPeopleUnified(
  viewer: Viewer | undefined,
  q?: string,
): Promise<PeopleEntry[]> {
  const term = (q ?? "").trim();
  const where: Prisma.PersonWhereInput = { ...activeFilter };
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
    take: 120,
    orderBy: { fullName: "asc" },
    select: {
      id: true,
      fullName: true,
      honorific: true,
      region: true,
      locationType: true,
      gender: true,
      expertise: { select: { expertise: { select: { name: true } } } },
      affiliations: {
        where: { isCurrent: true },
        take: 1,
        select: { role: true, organization: { select: { name: true } } },
      },
    },
  });

  const ids = people.map((p) => p.id);
  // Which of these the viewer is entitled to see in full.
  const visibleRows = await prisma.person.findMany({
    where: { id: { in: ids }, ...(await visiblePersonWhere(viewer)) },
    select: { id: true },
  });
  const visible = new Set(visibleRows.map((r) => r.id));

  // Which the viewer's entity already has linked, or has a pending request for.
  let linked = new Set<string>();
  let pending = new Set<string>();
  const entityId = viewer?.qfEntityId;
  if (entityId) {
    const [links, reqs] = await Promise.all([
      prisma.personEntity.findMany({
        where: { entityId, personId: { in: ids } },
        select: { personId: true },
      }),
      prisma.expertRequest.findMany({
        where: { entityId, status: "PENDING", personId: { in: ids } },
        select: { personId: true },
      }),
    ]);
    linked = new Set(links.map((l) => l.personId));
    pending = new Set(reqs.map((r) => r.personId));
  }

  return people.map((p) => ({
    id: p.id,
    fullName: p.fullName,
    honorific: p.honorific,
    region: p.region,
    locationType: p.locationType,
    gender: p.gender as string | null,
    expertise: p.expertise.map((e) => e.expertise.name),
    visible: visible.has(p.id),
    linked: linked.has(p.id),
    requested: pending.has(p.id),
    current: p.affiliations[0]
      ? { role: p.affiliations[0].role, org: p.affiliations[0].organization.name }
      : null,
  }));
}

export async function listOrganizations() {
  return prisma.organization.findMany({
    where: activeFilter,
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
}

export async function listExpertise() {
  return prisma.expertise.findMany({ orderBy: { name: "asc" } });
}

// Featured experts for the directory landing marquee: active people with a
// current affiliation, with their current role + organization.
export async function listFeaturedExperts(viewer?: Viewer) {
  const rows = await prisma.person.findMany({
    where: {
      deletedAt: null,
      affiliations: { some: { isCurrent: true } },
      ...(await visiblePersonWhere(viewer)),
    },
    select: {
      id: true,
      fullName: true,
      honorific: true,
      gender: true,
      photoUrl: true,
      affiliations: {
        where: { isCurrent: true },
        take: 1,
        select: { role: true, organization: { select: { name: true } } },
      },
    },
    orderBy: { updatedAt: "desc" },
    take: 18,
  });
  return rows.map((p) => ({
    id: p.id,
    fullName: p.fullName,
    honorific: p.honorific,
    gender: p.gender as string | null,
    photoUrl: p.photoUrl,
    role: p.affiliations[0]?.role ?? "Expert",
    org: p.affiliations[0]?.organization.name ?? "Qatar Foundation",
  }));
}

// Hero counts for the /discover landing. The Person model has no talent-type
// field, so these bind to real, defensible slices of the directory (surfaced on
// the page): "Alumni" = people with a past (ended) affiliation; "QF Talents" =
// local talent; "External Experts" = international talent. Entity-scoped so the
// numbers respect the viewer's visibility, like every other people query.
export async function discoverCounts(viewer?: Viewer) {
  const scope = await visiblePersonWhere(viewer);
  const base = { deletedAt: null, ...scope };
  const [alumni, qfTalents, external] = await Promise.all([
    prisma.person.count({ where: { ...base, affiliations: { some: { isCurrent: false } } } }),
    prisma.person.count({ where: { ...base, locationType: "LOCAL" } }),
    prisma.person.count({ where: { ...base, locationType: "INTERNATIONAL" } }),
  ]);
  return { alumni, qfTalents, external };
}

export async function listEntities() {
  return prisma.qFEntity.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
}

// All categories + tags, including archived — for the admin module.
export async function listAdminTagCategories() {
  return prisma.tagCategory.findMany({
    orderBy: { name: "asc" },
    include: { tags: { orderBy: { name: "asc" } } },
  });
}

// Only non-archived categories/tags — for filter panels and assignment pickers.
export async function listActiveTagsGrouped() {
  return prisma.tagCategory.findMany({
    where: { archived: false },
    orderBy: { name: "asc" },
    include: { tags: { where: { archived: false }, orderBy: { name: "asc" } } },
  });
}

// Non-archived Strategic Initiative tags — for linking interactions.
export async function listInitiativeTags() {
  return prisma.tag.findMany({
    where: { archived: false, category: { name: "Strategic Initiative" } },
    orderBy: { name: "asc" },
  });
}

export async function listOrganizationsForPicker() {
  return prisma.organization.findMany({
    where: activeFilter,
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
