// Demo seed: a few opportunities with matched candidates. Idempotent by title.
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
process.loadEnvFile();
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const entity = await prisma.qFEntity.findFirst({ select: { id: true } });
const admin = await prisma.user.findFirst({ where: { role: { name: "SUPER_ADMIN" } }, select: { id: true } });
const allExp = await prisma.expertise.findMany({ select: { id: true, name: true } });
const expByName = (n) => allExp.find((e) => e.name.toLowerCase().includes(n.toLowerCase()));

function pick(...names) {
  return names.map(expByName).filter(Boolean);
}

const SPECS = [
  { title: "Arabic conversational AI advisor for a government chatbot", type: "ADVISORY", commitment: "2 days / month", exp: pick("Arabic NLP", "Artificial Intelligence", "Machine Learning") },
  { title: "Health data science project lead (clinical records)", type: "PROJECT", commitment: "6-month project", exp: pick("Health Informatics", "Data Science", "Machine Learning") },
  { title: "Mentor for early-career researchers in responsible AI", type: "MENTORING", commitment: "Monthly sessions", exp: pick("Responsible AI", "Artificial Intelligence", "Ethics") },
];

function score(required, cand) {
  const cov = required.length ? cand.filter((c) => required.includes(c)).length / required.length : 0;
  return Math.min(100, Math.round(cov * 80));
}

const people = await prisma.person.findMany({
  where: { deletedAt: null, status: "ACTIVE" },
  select: { id: true, fullName: true, openToEngage: true, validationStatus: true, engagementCount: true,
    expertise: { select: { expertise: { select: { id: true, name: true } } } } },
});

let created = 0;
for (const s of SPECS) {
  const existing = await prisma.opportunity.findFirst({ where: { title: s.title } });
  if (existing) continue;
  const reqIds = [...new Set(s.exp.map((e) => e.id))];
  const opp = await prisma.opportunity.create({
    data: { title: s.title, type: s.type, commitment: s.commitment, qfEntityId: entity.id, createdById: admin.id,
      expertise: { create: reqIds.map((id) => ({ expertiseId: id })) } },
  });
  const ranked = people.map((p) => {
    const ids = p.expertise.map((pe) => pe.expertise.id);
    const names = p.expertise.filter((pe) => reqIds.includes(pe.expertise.id)).map((pe) => pe.expertise.name);
    let sc = score(reqIds, ids);
    if (p.validationStatus === "VERIFIED") sc += 8;
    if (p.openToEngage) sc += 8;
    sc += Math.min(4, p.engagementCount);
    return { id: p.id, sc: Math.min(100, sc), matched: names,
      rationale: names.length ? `covers ${names.slice(0,3).join(", ")}` : "limited overlap" };
  }).filter((r) => r.matched.length).sort((a, b) => b.sc - a.sc).slice(0, 12);
  for (const r of ranked) {
    await prisma.opportunityMatch.create({ data: { opportunityId: opp.id, personId: r.id, score: r.sc, rationale: r.rationale, status: "SUGGESTED", createdById: admin.id } });
  }
  created++;
  console.log(`${s.title} -> ${ranked.length} matches`);
}
console.log(`opportunities created: ${created}`);
await prisma.$disconnect();
