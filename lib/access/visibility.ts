import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

// Entity-scoped visibility for experts (people). An expert is visible to a
// viewer when the viewer is SUPER_ADMIN, when the viewer's entity is linked to
// the expert (PersonEntity), or when an entity-level AccessGrant opens that
// specific expert to the viewer's entity. Organizations stay shared.

export type Viewer = { roleName: string; qfEntityId: string };

export function seesAllPeople(v: Viewer | null | undefined): boolean {
  return !!v && v.roleName === "SUPER_ADMIN";
}

// Raw-SQL predicate for the search module, scoping the "Person p" alias. Returns
// null when the viewer sees everyone (no restriction to add).
export function visiblePersonSqlForP(v: Viewer | null | undefined): Prisma.Sql | null {
  if (seesAllPeople(v)) return null;
  if (!v) return Prisma.sql`false`;
  return Prisma.sql`(
    EXISTS (SELECT 1 FROM "PersonEntity" pe WHERE pe."personId" = p.id AND pe."entityId" = ${v.qfEntityId})
    OR EXISTS (SELECT 1 FROM "AccessGrant" g WHERE g."resourceType" = 'PERSON' AND g."resourceId" = p.id AND g."subjectType" = 'ENTITY' AND g."subjectId" = ${v.qfEntityId})
  )`;
}

// Prisma `Person` where fragment for findMany/findFirst. Empty for viewers who
// see everyone. Merge into an existing where with a spread.
export async function visiblePersonWhere(v: Viewer | null | undefined): Promise<Prisma.PersonWhereInput> {
  if (seesAllPeople(v)) return {};
  if (!v) return { id: "__no_access__" };
  const granted = await prisma.accessGrant.findMany({
    where: { resourceType: "PERSON", subjectType: "ENTITY", subjectId: v.qfEntityId },
    select: { resourceId: true },
  });
  const grantedIds = granted.map((g) => g.resourceId);
  return {
    OR: [
      { entityLinks: { some: { entityId: v.qfEntityId } } },
      ...(grantedIds.length ? [{ id: { in: grantedIds } }] : []),
    ],
  };
}

// Whether a specific expert is visible to the viewer. Used to guard the profile.
export async function canSeePerson(v: Viewer | null | undefined, personId: string): Promise<boolean> {
  if (seesAllPeople(v)) return true;
  if (!v) return false;
  const where = await visiblePersonWhere(v);
  const found = await prisma.person.findFirst({
    where: { id: personId, ...where },
    select: { id: true },
  });
  return found !== null;
}
