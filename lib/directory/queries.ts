import { prisma } from "@/lib/db/prisma";
import { activeFilter } from "./constants";
import { sortAffiliationsNewestFirst } from "./affiliations";
import { buildPersonTimelines } from "./timelines";

// A person profile: the record + expertise, plus its TWO separate histories
// (affiliations and QF interactions) fetched independently. Returns the person
// even if soft-deleted so the profile page can show an Archived banner.
export async function getPerson(id: string) {
  const person = await prisma.person.findUnique({
    where: { id },
    include: {
      affiliations: { include: { organization: true } },
      expertise: { include: { expertise: true } },
    },
  });
  if (!person) return null;

  const interactions = await prisma.interaction.findMany({
    where: { subjectType: "PERSON", subjectId: id, ...activeFilter },
    orderBy: { startDate: "desc" },
  });

  // Build the two parallel histories as separate lists (never merged).
  const timelines = buildPersonTimelines(
    sortAffiliationsNewestFirst(person.affiliations),
    interactions,
  );
  return { person, ...timelines };
}

// An organization profile: the record + EVERYONE ever affiliated (past and
// present) and QF interactions with the org.
export async function getOrganization(id: string) {
  const organization = await prisma.organization.findUnique({
    where: { id },
    include: {
      affiliations: { include: { person: true } },
    },
  });
  if (!organization) return null;

  const interactions = await prisma.interaction.findMany({
    where: { subjectType: "ORGANIZATION", subjectId: id, ...activeFilter },
    orderBy: { startDate: "desc" },
  });

  return { organization, affiliations: organization.affiliations, interactions };
}

export async function listPeople() {
  return prisma.person.findMany({
    where: activeFilter,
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

export async function listTagCategoriesWithTags() {
  return prisma.tagCategory.findMany({
    orderBy: { name: "asc" },
    include: { tags: { orderBy: { name: "asc" } } },
  });
}

export async function listOrganizationsForPicker() {
  return prisma.organization.findMany({
    where: activeFilter,
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
