/**
 * Demo tasks for the R2 Collaboration board. Additive; skips if tasks exist.
 * Run: npx tsx prisma/tasks-seed.ts
 */
import { PrismaClient, type Prisma, type TaskStatus, type TaskPriority } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

try {
  process.loadEnvFile();
} catch {
  /* env may already be present */
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

function daysFromNow(n: number): Date {
  const d = new Date("2026-07-04T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}

const ROWS: {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  linkPerson?: boolean;
  linkPosition?: boolean;
  due?: number;
}[] = [
  { title: "Search directory for Arabic NLP advisors", status: "TODO", priority: "MEDIUM", due: 6 },
  { title: "Draft thematic summary for the Climate initiative", status: "TODO", priority: "LOW", due: 12 },
  { title: "Complete attribute mapping for the legacy import", status: "TODO", priority: "LOW" },
  { title: "Coordinate WISE panel invitations", status: "IN_PROGRESS", priority: "MEDIUM", due: 3 },
  { title: "Engage Sidra clinical data scientists", status: "IN_PROGRESS", priority: "MEDIUM", linkPerson: true, due: 9 },
  { title: "Review board nomination mappings", status: "IN_PROGRESS", priority: "HIGH", linkPosition: true, due: 2 },
  { title: "Validate governed profiles for the QCRI cohort", status: "IN_REVIEW", priority: "HIGH", linkPerson: true, due: 1 },
  { title: "Prepare succession shortlist for Research Council Chair", status: "IN_REVIEW", priority: "HIGH", linkPosition: true },
  { title: "Confirm data-quality SLA with the entity focal person", status: "BLOCKED", priority: "HIGH" },
  { title: "Onboard the new R&D editor", status: "DONE", priority: "LOW", due: -4 },
  { title: "Reach out re: sovereign government chatbot", status: "IN_PROGRESS", priority: "HIGH", linkPerson: true, due: 5 },
  { title: "Cross-entity engagement review for QF R&D", status: "TODO", priority: "MEDIUM", due: 14 },
];

async function main() {
  const existing = await prisma.task.count();
  if (existing > 0) {
    console.log(`tasks already exist (${existing}); skipping. ready:`);
    return;
  }

  const [entities, users, people, positions] = await Promise.all([
    prisma.qFEntity.findMany({ select: { id: true } }),
    prisma.user.findMany({ select: { id: true } }),
    prisma.person.findMany({ where: { deletedAt: null }, select: { id: true }, take: 20 }),
    prisma.position.findMany({ select: { id: true }, take: 10 }),
  ]);
  if (!entities.length || !users.length) throw new Error("Base seed missing. Run npm run db:seed first.");

  const pick = <T,>(arr: T[], i: number): T => arr[i % arr.length];
  const data: Prisma.TaskCreateManyInput[] = ROWS.map((r, i) => ({
    title: r.title,
    status: r.status,
    priority: r.priority,
    qfEntityId: pick(entities, i).id,
    assigneeId: i % 4 === 0 ? null : pick(users, i).id,
    createdById: users[0].id,
    dueDate: r.due !== undefined ? daysFromNow(r.due) : null,
    completedAt: r.status === "DONE" ? daysFromNow(-4) : null,
    subjectType: r.linkPerson ? "PERSON" : r.linkPosition ? "POSITION" : null,
    subjectId: r.linkPerson
      ? (pick(people, i)?.id ?? null)
      : r.linkPosition
        ? (pick(positions, i)?.id ?? null)
        : null,
  }));

  await prisma.task.createMany({ data });
  const total = await prisma.task.count();
  console.log(`Tasks seed ready: ${total} tasks created.`);
}

main()
  .then(() => prisma.$disconnect())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
