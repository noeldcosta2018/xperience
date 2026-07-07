/**
 * Seed the default shared workflow definitions.
 * - Expert access approval: one super-admin approval level. Requests route
 *   through it, so behaviour matches the previous direct approval, but the flow
 *   is now visible and configurable (up to 5 levels) in the admin module.
 * - A generic two-step review + approval, as a ready example.
 *
 * Idempotent. Run: npx tsx prisma/workflow-seed.ts
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

process.loadEnvFile();
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const existing = await prisma.workflowDefinition.findFirst({
    where: { subjectType: "EXPERT_REQUEST", qfEntityId: null },
  });
  if (!existing) {
    const def = await prisma.workflowDefinition.create({
      data: {
        name: "Expert access approval",
        description:
          "Approve an entity's request to access an expert. Approving links the expert to the entity and unlocks the full profile.",
        subjectType: "EXPERT_REQUEST",
        qfEntityId: null,
        isSystem: true,
        stages: {
          create: [
            {
              level: 1,
              name: "Qatar Foundation approval",
              type: "APPROVAL",
              assigneeType: "SUPER_ADMIN",
              onReject: "CANCEL",
            },
          ],
        },
      },
    });
    console.log("Created Expert access approval workflow:", def.id);
  } else {
    console.log("Expert access approval workflow already exists.");
  }

  const gen = await prisma.workflowDefinition.findFirst({
    where: { subjectType: "GENERIC", qfEntityId: null },
  });
  if (!gen) {
    await prisma.workflowDefinition.create({
      data: {
        name: "Two-step review and approval",
        description: "A generic review then approval, usable for any ad-hoc item.",
        subjectType: "GENERIC",
        qfEntityId: null,
        isSystem: true,
        stages: {
          create: [
            { level: 1, name: "Peer review", type: "REVIEW", assigneeType: "ENTITY_ADMIN", onReject: "CANCEL" },
            { level: 2, name: "Final approval", type: "APPROVAL", assigneeType: "SUPER_ADMIN", onReject: "STEP_BACK" },
          ],
        },
      },
    });
    console.log("Created generic two-step workflow.");
  } else {
    console.log("Generic workflow already exists.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
