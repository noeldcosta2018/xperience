/**
 * Make every organization an entity (a consumer that can request experts), with
 * Qatar Foundation as the main entity holding the super admin. Additive and
 * idempotent. Run: npx tsx prisma/entities-from-orgs-seed.ts
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

try {
  process.loadEnvFile();
} catch {
  /* env may already be present */
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 42) || "org";
}

async function main() {
  // 1) Qatar Foundation is the main/parent entity, and holds the super admin.
  const qf = await prisma.qFEntity.upsert({
    where: { slug: "qf" },
    update: { isMain: true, name: "Qatar Foundation" },
    create: { name: "Qatar Foundation", slug: "qf", isMain: true, primaryColor: "#7A1F3D" },
  });
  await prisma.qFEntity.updateMany({ where: { slug: { not: "qf" }, isMain: true }, data: { isMain: false } });
  const movedSuper = await prisma.user.updateMany({ where: { email: "super@qf.test" }, data: { qfEntityId: qf.id } });

  // 2) One entity per organization (idempotent, linked by organizationId).
  const orgs = await prisma.organization.findMany({
    where: { deletedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  const slugs = new Set((await prisma.qFEntity.findMany({ select: { slug: true } })).map((e) => e.slug));

  let created = 0;
  let already = 0;
  for (const o of orgs) {
    const existing = await prisma.qFEntity.findUnique({ where: { organizationId: o.id }, select: { id: true } });
    if (existing) {
      already++;
      continue;
    }
    const slug = slugify(o.name);
    let candidate = slug;
    let n = 2;
    while (slugs.has(candidate)) candidate = `${slug}-${n++}`;
    slugs.add(candidate);
    await prisma.qFEntity.create({ data: { name: o.name, slug: candidate, organizationId: o.id } });
    created++;
  }

  const total = await prisma.qFEntity.count();
  console.log(
    `Qatar Foundation main entity ready (super moved: ${movedSuper.count}). ` +
      `Organizations as entities: ${created} created, ${already} already linked. Total entities now: ${total}.`,
  );
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
