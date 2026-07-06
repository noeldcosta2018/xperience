/**
 * Seed the expert-to-entity visibility links (PersonEntity).
 *
 * An expert is linked to every entity that has actually engaged them (their QF
 * interactions), plus their primary owner entity as a floor so no expert is
 * orphaned. Experts engaged by more than one entity end up linked to several,
 * which is the intended "one or multiple entities" behaviour. Only linked
 * entities can see the expert (plus SUPER_ADMIN and any access grant).
 *
 * Test data. Idempotent. Run: npx tsx prisma/entity-links-seed.ts
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

try {
  process.loadEnvFile();
} catch {
  /* env may already be present */
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const entities = await prisma.qFEntity.findMany({ select: { id: true, name: true } });
  const fallback = entities[0]?.id;
  if (!fallback) throw new Error("No entities found. Run the base seed first.");

  const people = await prisma.person.findMany({
    where: { deletedAt: null },
    select: { id: true, ownerEntityId: true },
  });

  // Which entities have interacted with each person.
  const interactions = await prisma.interaction.groupBy({
    by: ["subjectId", "qfEntityId"],
    where: { subjectType: "PERSON", deletedAt: null },
  });
  const engagedBy = new Map<string, Set<string>>();
  for (const i of interactions) {
    if (!engagedBy.has(i.subjectId)) engagedBy.set(i.subjectId, new Set());
    engagedBy.get(i.subjectId)!.add(i.qfEntityId);
  }

  let rows = 0;
  const dist = new Map<string, number>(); // entityId -> count of people it can see
  let multi = 0;
  for (const p of people) {
    const set = new Set<string>(engagedBy.get(p.id) ?? []);
    if (p.ownerEntityId) set.add(p.ownerEntityId);
    if (set.size === 0) set.add(fallback);

    await prisma.$transaction([
      prisma.personEntity.deleteMany({ where: { personId: p.id } }),
      prisma.personEntity.createMany({
        data: [...set].map((entityId) => ({ personId: p.id, entityId })),
        skipDuplicates: true,
      }),
    ]);
    rows += set.size;
    if (set.size > 1) multi++;
    for (const e of set) dist.set(e, (dist.get(e) ?? 0) + 1);
  }

  console.log(`done. ${people.length} experts linked, ${rows} links, ${multi} linked to more than one entity.`);
  for (const e of entities) {
    console.log(`  ${e.name}: sees ${dist.get(e.id) ?? 0} experts`);
  }
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
