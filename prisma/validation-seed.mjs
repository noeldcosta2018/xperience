// Demo-only: give the directory a realistic validation spread so Insights and
// the validation queue show meaningful numbers. Idempotent (re-run safe).
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
process.loadEnvFile();
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const people = await prisma.person.findMany({
  where: { deletedAt: null, status: "ACTIVE" },
  select: { id: true, primaryEmail: true, affiliations: { where: { isCurrent: true }, select: { id: true }, take: 1 } },
  orderBy: { createdAt: "asc" },
});
const entity = await prisma.qFEntity.findFirst({ select: { id: true } });
const admin = await prisma.user.findFirst({ where: { role: { name: "SUPER_ADMIN" } }, select: { id: true } });

let verified = 0, flagged = 0;
for (let i = 0; i < people.length; i++) {
  const p = people[i];
  const complete = !!p.primaryEmail && p.affiliations.length > 0;
  // Verify ~55% of well-populated profiles; flag every 9th; leave the rest.
  if (complete && i % 2 === 0) {
    await prisma.person.update({
      where: { id: p.id },
      data: { validationStatus: "VERIFIED", validatedById: admin?.id ?? null, validatedByEntityId: entity?.id ?? null, validatedAt: new Date() },
    });
    verified++;
  } else if (i % 9 === 4) {
    await prisma.person.update({
      where: { id: p.id },
      data: { validationStatus: "NEEDS_UPDATE", validatedById: null, validatedByEntityId: null, validatedAt: null },
    });
    flagged++;
  }
}
console.log(`people=${people.length} verified=${verified} flagged=${flagged}`);
await prisma.$disconnect();
