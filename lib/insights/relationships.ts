import { prisma } from "@/lib/db/prisma";

export type EntityRel = {
  id: string;
  name: string;
  organizations: { id: string; name: string; count: number }[];
  experts: { id: string; name: string; via: "engaged" | "candidate" | "shortlisted" }[];
  orgCount: number;
  expertCount: number;
};

// Per-entity relationship view: for each QF entity, the external organizations it
// has engaged and the experts it is connected to. Correlation comes from the
// shared data, QF interactions tagged to the entity, succession candidates on
// the entity's positions, and shortlisted marketplace matches. Read-only.
export async function getEntityRelationships(): Promise<EntityRel[]> {
  const [entities, interactions, positions, opportunities] = await Promise.all([
    prisma.qFEntity.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.interaction.findMany({
      where: { deletedAt: null },
      select: { qfEntityId: true, subjectType: true, subjectId: true },
    }),
    prisma.position.findMany({ select: { qfEntityId: true, mappings: { select: { personId: true } } } }),
    prisma.opportunity.findMany({
      where: { deletedAt: null },
      select: {
        qfEntityId: true,
        matches: {
          where: { status: { in: ["SHORTLISTED", "CONTACTED", "PLACED"] } },
          select: { personId: true },
        },
      },
    }),
  ]);

  const orgByEntity = new Map<string, Map<string, number>>();
  const personByEntity = new Map<string, Map<string, EntityRel["experts"][number]["via"]>>();
  const addOrg = (e: string, id: string) => {
    const m = orgByEntity.get(e) ?? new Map<string, number>();
    m.set(id, (m.get(id) ?? 0) + 1);
    orgByEntity.set(e, m);
  };
  // Interactions are the strongest signal, so let "engaged" win over the others.
  const addPerson = (e: string, id: string, via: EntityRel["experts"][number]["via"]) => {
    const m = personByEntity.get(e) ?? new Map<string, EntityRel["experts"][number]["via"]>();
    const cur = m.get(id);
    if (!cur || (via === "engaged" && cur !== "engaged")) m.set(id, via);
    personByEntity.set(e, m);
  };

  for (const it of interactions) {
    if (!it.subjectId) continue;
    if (it.subjectType === "ORGANIZATION") addOrg(it.qfEntityId, it.subjectId);
    else if (it.subjectType === "PERSON") addPerson(it.qfEntityId, it.subjectId, "engaged");
  }
  for (const p of positions) for (const m of p.mappings) addPerson(p.qfEntityId, m.personId, "candidate");
  for (const o of opportunities) for (const m of o.matches) addPerson(o.qfEntityId, m.personId, "shortlisted");

  const orgIds = [...new Set([...orgByEntity.values()].flatMap((m) => [...m.keys()]))];
  const personIds = [...new Set([...personByEntity.values()].flatMap((m) => [...m.keys()]))];
  const [orgs, persons, affiliations] = await Promise.all([
    orgIds.length
      ? prisma.organization.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } })
      : [],
    personIds.length
      ? prisma.person.findMany({ where: { id: { in: personIds } }, select: { id: true, fullName: true } })
      : [],
    personIds.length
      ? prisma.affiliation.findMany({
          where: { personId: { in: personIds }, isCurrent: true },
          select: { personId: true, organizationId: true, organization: { select: { name: true } } },
        })
      : [],
  ]);
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));
  const personName = new Map(persons.map((p) => [p.id, p.fullName]));

  // Current org(s) per connected person, so an entity's organizations include
  // where its experts actually work, not only orgs it engaged directly.
  const personOrgs = new Map<string, { id: string; name: string }[]>();
  for (const af of affiliations) {
    const arr = personOrgs.get(af.personId) ?? [];
    arr.push({ id: af.organizationId, name: af.organization.name });
    personOrgs.set(af.personId, arr);
  }

  return entities.map((e) => {
    const agg = new Map<string, { id: string; name: string; count: number }>();
    // Direct organization engagements.
    for (const [id, count] of orgByEntity.get(e.id) ?? new Map<string, number>()) {
      agg.set(id, { id, name: orgName.get(id) ?? "—", count });
    }
    const pMap = personByEntity.get(e.id) ?? new Map<string, EntityRel["experts"][number]["via"]>();
    // Organizations the connected experts are affiliated with.
    for (const pid of pMap.keys()) {
      for (const org of personOrgs.get(pid) ?? []) {
        const cur = agg.get(org.id);
        if (cur) cur.count += 1;
        else agg.set(org.id, { id: org.id, name: org.name, count: 1 });
      }
    }
    const organizations = [...agg.values()].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );
    const experts = [...pMap.entries()]
      .map(([id, via]) => ({ id, name: personName.get(id) ?? "—", via }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return {
      id: e.id,
      name: e.name,
      organizations: organizations.slice(0, 6),
      experts: experts.slice(0, 8),
      orgCount: organizations.length,
      expertCount: experts.length,
    };
  });
}
