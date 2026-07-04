// Demo seed: two projects with members and a few linked interactions. Idempotent by name.
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
process.loadEnvFile();
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const entity = await prisma.qFEntity.findFirst({ select: { id: true } });
const admin = await prisma.user.findFirst({ where: { role: { name: "SUPER_ADMIN" } }, select: { id: true } });
const people = await prisma.person.findMany({ where: { deletedAt: null, status: "ACTIVE" }, select: { id: true }, take: 12, orderBy: { fullName: "asc" } });

const SPECS = [
  { name: "National AI Strategy Advisory", status: "ACTIVE", roles: ["Lead advisor", "Researcher", "Domain expert", "Facilitator"] },
  { name: "Health Data Ecosystem Pilot", status: "PLANNING", roles: ["Principal investigator", "Data scientist", "Clinical lead"] },
];

let created = 0, idx = 0;
for (const s of SPECS) {
  if (await prisma.project.findFirst({ where: { name: s.name } })) continue;
  const proj = await prisma.project.create({
    data: { name: s.name, status: s.status, qfEntityId: entity.id, createdById: admin.id,
      description: `${s.name}: a cross-entity effort drawing on the directory.` },
  });
  for (const role of s.roles) {
    const p = people[idx % people.length]; idx++;
    await prisma.projectMember.create({ data: { projectId: proj.id, personId: p.id, role } }).catch(()=>{});
  }
  // link up to 3 interactions of the first member to this project
  const firstMember = await prisma.projectMember.findFirst({ where: { projectId: proj.id }, select: { personId: true } });
  if (firstMember) {
    const ints = await prisma.interaction.findMany({ where: { subjectType: "PERSON", subjectId: firstMember.personId, deletedAt: null, projectId: null }, take: 3, select: { id: true } });
    for (const it of ints) await prisma.interaction.update({ where: { id: it.id }, data: { projectId: proj.id } });
  }
  created++;
  console.log(`${s.name} created with ${s.roles.length} members`);
}
console.log(`projects created: ${created}`);
await prisma.$disconnect();
