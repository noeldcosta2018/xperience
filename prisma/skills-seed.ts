/**
 * Regenerate granular inferred skills for every person.
 *
 * The original intelligence seed copied each person's broad expertise names in
 * as "skills", so they duplicated the expertise tags on the profile. This
 * replaces them with granular, scored skills inferred from expertise and role
 * (see lib/intelligence/skills.ts), while preserving any crafted granular
 * skills already on a profile (for example the hand-authored AI persona skills
 * that the natural-language search relies on).
 *
 * Deterministic and safe to re-run. Run: npx tsx prisma/skills-seed.ts
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { inferSkills } from "../lib/intelligence/skills";

try {
  process.loadEnvFile();
} catch {
  /* env may already be present */
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const people = await prisma.person.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      expertise: { select: { expertise: { select: { name: true } } } },
      affiliations: {
        where: { isCurrent: true },
        select: { role: true },
        orderBy: { startDate: "desc" },
      },
      inferredSkills: { select: { name: true, confidence: true } },
    },
  });
  console.log(`regenerating inferred skills for ${people.length} people…`);

  let changed = 0;
  let totalSkills = 0;
  for (const p of people) {
    const expertise = p.expertise.map((e) => e.expertise.name);
    const expLower = new Set(expertise.map((e) => e.toLowerCase()));
    const roles = p.affiliations.map((a) => a.role);

    // Keep existing skills that are genuinely granular (not a copy of an
    // expertise name), so crafted persona skills survive with their scores.
    const kept = new Map<string, { name: string; confidence: number }>();
    for (const s of p.inferredSkills) {
      const key = s.name.toLowerCase();
      if (!expLower.has(key)) kept.set(key, { name: s.name, confidence: s.confidence });
    }

    // Inferred granular skills from expertise and role.
    const generated = inferSkills({ id: p.id, expertise, roles, max: 8 });

    // Merge: kept skills win their confidence; add generated; drop anything
    // that duplicates an expertise tag; sort by confidence; cap at 8.
    const merged = new Map(kept);
    for (const g of generated) {
      const key = g.name.toLowerCase();
      if (expLower.has(key)) continue;
      if (!merged.has(key)) merged.set(key, g);
    }
    const final = [...merged.values()]
      .sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name))
      .slice(0, 8);

    await prisma.$transaction([
      prisma.inferredSkill.deleteMany({ where: { personId: p.id } }),
      prisma.inferredSkill.createMany({
        data: final.map((s) => ({ personId: p.id, name: s.name, confidence: s.confidence })),
        skipDuplicates: true,
      }),
    ]);
    changed++;
    totalSkills += final.length;
  }

  console.log(`done. ${changed} people updated, ${totalSkills} skill rows, avg ${(totalSkills / changed).toFixed(1)} per person.`);
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
