// Seed: QF entities, the five roles, test users, the default MappingStatus set,
// tag categories, and a starter expertise taxonomy. Idempotent (upsert).
// Run with: npm run db:seed
import { PrismaClient, type Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "../lib/auth/password";

// Prisma 7 doesn't auto-load .env; do it before reading the connection string.
try {
  process.loadEnvFile();
} catch {
  // env may already be present (e.g. in CI)
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const ROLES: { name: string; permissions: Prisma.InputJsonValue }[] = [
  {
    name: "SUPER_ADMIN",
    permissions: {
      manageEntities: true,
      manageUsers: true,
      manageRoles: true,
      manageTaxonomies: true,
      registerPositions: true,
      import: true,
      editAll: true,
    },
  },
  {
    name: "ENTITY_ADMIN",
    permissions: {
      manageUsersOwnEntity: true,
      manageGrants: true,
      registerPositions: true,
      editOwned: true,
    },
  },
  {
    name: "EDITOR",
    permissions: {
      editProfiles: true,
      editAffiliations: true,
      editInteractions: true,
      editTags: true,
    },
  },
  {
    name: "CONTRIBUTOR",
    permissions: { addInteractions: true, addTags: true },
  },
  {
    name: "VIEWER",
    permissions: { read: true },
  },
];

// name, order, isTerminal — the working default set (decisions.md #1).
const MAPPING_STATUSES: [string, number, boolean][] = [
  ["Shortlisted", 1, false],
  ["Nominated", 2, false],
  ["Under Review", 3, false],
  ["Confirmed", 4, false],
  ["Declined", 5, true],
  ["Not Selected", 6, true],
];

const TAG_CATEGORIES = ["Strategic Initiative", "Theme", "Demographic"];
const EXPERTISE = [
  "Climate Policy",
  "Education Reform",
  "Public Health",
  "AI & Data Science",
  "Islamic Finance",
];

async function main() {
  const wise = await prisma.qFEntity.upsert({
    where: { slug: "wise" },
    update: {},
    create: { name: "WISE", slug: "wise", primaryColor: "#0F4C81" },
  });
  const rnd = await prisma.qFEntity.upsert({
    where: { slug: "rnd" },
    update: {},
    create: { name: "QF R&D", slug: "rnd", primaryColor: "#7A2048" },
  });

  const roleByName: Record<string, string> = {};
  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { permissions: r.permissions },
      create: { name: r.name, permissions: r.permissions },
    });
    roleByName[r.name] = role.id;
  }

  const passwordHash = await hashPassword("Passw0rd!");
  const users: {
    email: string;
    name: string;
    entityId: string;
    role: string;
  }[] = [
    { email: "super@qf.test", name: "Super Admin", entityId: rnd.id, role: "SUPER_ADMIN" },
    { email: "admin.wise@qf.test", name: "WISE Admin", entityId: wise.id, role: "ENTITY_ADMIN" },
    { email: "editor.rnd@qf.test", name: "R&D Editor", entityId: rnd.id, role: "EDITOR" },
    { email: "viewer@qf.test", name: "WISE Viewer", entityId: wise.id, role: "VIEWER" },
  ];
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { passwordHash, qfEntityId: u.entityId, roleId: roleByName[u.role] },
      create: {
        email: u.email,
        name: u.name,
        passwordHash,
        qfEntityId: u.entityId,
        roleId: roleByName[u.role],
      },
    });
  }

  for (const [name, order, isTerminal] of MAPPING_STATUSES) {
    await prisma.mappingStatus.upsert({
      where: { name },
      update: { order, isTerminal },
      create: { name, order, isTerminal },
    });
  }

  const categoryIdByName: Record<string, string> = {};
  for (const name of TAG_CATEGORIES) {
    const cat = await prisma.tagCategory.upsert({ where: { name }, update: {}, create: { name } });
    categoryIdByName[name] = cat.id;
  }

  // A few sample tags for display (full tag CRUD + assignment lands in Phase 4).
  const SAMPLE_TAGS: Record<string, string[]> = {
    "Strategic Initiative": ["Grand Challenge 2"],
    Theme: ["Women in Tech", "Climate"],
    Demographic: ["Youth"],
  };
  for (const [category, tags] of Object.entries(SAMPLE_TAGS)) {
    const categoryId = categoryIdByName[category];
    for (const name of tags) {
      await prisma.tag.upsert({
        where: { categoryId_name: { categoryId, name } },
        update: {},
        create: { name, categoryId },
      });
    }
  }

  for (const name of EXPERTISE) {
    await prisma.expertise.upsert({ where: { name }, update: {}, create: { name } });
  }

  // Future field-gating switch — OFF in v1 (read stays open). See decisions.md #2.
  await prisma.appConfig.upsert({
    where: { key: "fieldGatingEnabled" },
    update: {},
    create: { key: "fieldGatingEnabled", value: "false" },
  });

  console.log(
    `seed: ${users.length} users, ${ROLES.length} roles, 2 entities, ` +
      `${MAPPING_STATUSES.length} statuses, ${TAG_CATEGORIES.length} tag categories, ` +
      `${EXPERTISE.length} expertise. Test login: admin.wise@qf.test / Passw0rd!`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
