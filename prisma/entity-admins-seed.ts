/**
 * Create one entity-admin login per entity (interim, email + password) so each
 * entity can be signed into and its scoped view demonstrated. Qatar Foundation
 * (the main entity) keeps the super admin. SSO replaces these for production.
 *
 * Idempotent. Login password for all: Passw0rd!
 * Run: npx tsx prisma/entity-admins-seed.ts
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "../lib/auth/password";

try {
  process.loadEnvFile();
} catch {
  /* env may already be present */
}
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const role = await prisma.role.findUnique({ where: { name: "ENTITY_ADMIN" } });
  if (!role) throw new Error("ENTITY_ADMIN role missing. Run the base seed first.");
  const passwordHash = await hashPassword("Passw0rd!");

  // Every entity except the main one (Qatar Foundation), which holds super admin.
  const entities = await prisma.qFEntity.findMany({
    where: { isMain: false },
    select: { id: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });

  let created = 0;
  let existed = 0;
  const samples: string[] = [];
  for (const e of entities) {
    const email = `admin.${e.slug}@qf.test`;
    const found = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (found) {
      existed++;
      continue;
    }
    await prisma.user.create({
      data: { email, name: `${e.name} Admin`, passwordHash, qfEntityId: e.id, roleId: role.id },
    });
    created++;
    if (samples.length < 6) samples.push(email);
  }

  console.log(`Entity admins: ${created} created, ${existed} already existed. Password: Passw0rd!`);
  console.log("Sample logins:\n  " + samples.join("\n  "));
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
