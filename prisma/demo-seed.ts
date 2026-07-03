/**
 * Demo dataset for client presentations. Purges test/junk directory content and
 * generates a realistic, production-feel directory:
 *   - ~78 real Qatar organizations (50 government bodies + universities + NGOs)
 *   - 300 fully-populated people (names, contact, bio, expertise, affiliations,
 *     QF interactions, tags), owned across the QF internal entities
 *   - a handful of succession positions with mapped candidates
 *
 * Avatars are derived at render time (lib/avatar.ts), so no schema change.
 * Run: npx tsx prisma/demo-seed.ts
 */
import {
  PrismaClient,
  type Gender,
  type InteractionType,
  type LocationType,
  type OrgType,
  type PositionStatus,
  type PositionType,
  type Prisma,
} from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

try {
  process.loadEnvFile();
} catch {
  /* env may already be present */
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

// ---- deterministic-ish RNG helpers ---------------------------------------
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
function pickSome<T>(arr: T[], min: number, max: number): T[] {
  const n = min + Math.floor(Math.random() * (max - min + 1));
  const pool = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && pool.length; i++) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return out;
}
function chance(p: number): boolean {
  return Math.random() < p;
}
function yearsAgo(y: number): Date {
  const d = new Date("2025-01-01T00:00:00Z");
  d.setUTCFullYear(d.getUTCFullYear() - y);
  d.setUTCMonth(Math.floor(Math.random() * 12));
  return d;
}

// ---- reference data -------------------------------------------------------
const GOV = [
  "Amiri Diwan",
  "Ministry of Foreign Affairs",
  "Ministry of Interior",
  "Ministry of Defence",
  "Ministry of Finance",
  "Ministry of Public Health",
  "Ministry of Education and Higher Education",
  "Ministry of Municipality",
  "Ministry of Environment and Climate Change",
  "Ministry of Commerce and Industry",
  "Ministry of Transport",
  "Ministry of Communications and Information Technology",
  "Ministry of Labour",
  "Ministry of Social Development and Family",
  "Ministry of Justice",
  "Ministry of Endowments and Islamic Affairs",
  "Ministry of Culture",
  "Ministry of Sports and Youth",
  "Ministry of State for Energy Affairs",
  "Qatar Central Bank",
  "Planning and Statistics Authority",
  "Qatar Financial Centre Authority",
  "Qatar Financial Markets Authority",
  "General Tax Authority",
  "Public Works Authority (Ashghal)",
  "Qatar General Electricity and Water Corporation",
  "QatarEnergy",
  "Civil Aviation Authority",
  "Communications Regulatory Authority",
  "Qatar Tourism",
  "Qatar Museums",
  "Qatar National Library",
  "General Authority of Customs",
  "Government Communications Office",
  "National Human Rights Committee",
  "Supreme Judiciary Council",
  "Public Prosecution",
  "State Audit Bureau",
  "Administrative Control and Transparency Authority",
  "Qatar Olympic Committee",
  "Aspire Zone Foundation",
  "Supreme Committee for Delivery and Legacy",
  "Qatar Investment Authority",
  "Hamad Medical Corporation",
  "Primary Health Care Corporation",
  "Qatar Free Zones Authority",
  "Investment Promotion Agency Qatar",
  "Qatar Development Bank",
  "Qatar Rail",
  "Mowasalat (Karwa)",
];
const UNI: { name: string; intl: boolean }[] = [
  { name: "Qatar University", intl: false },
  { name: "Hamad Bin Khalifa University", intl: false },
  { name: "Weill Cornell Medicine-Qatar", intl: true },
  { name: "Georgetown University in Qatar", intl: true },
  { name: "Northwestern University in Qatar", intl: true },
  { name: "Carnegie Mellon University in Qatar", intl: true },
  { name: "Texas A&M University at Qatar", intl: true },
  { name: "VCUarts Qatar", intl: true },
  { name: "HEC Paris in Qatar", intl: true },
  { name: "University of Doha for Science and Technology", intl: false },
  { name: "Community College of Qatar", intl: false },
  { name: "Doha Institute for Graduate Studies", intl: false },
  { name: "Lusail University", intl: false },
  { name: "Qatar Aeronautical College", intl: false },
];
const NGO = [
  "Qatar Charity",
  "Qatar Red Crescent Society",
  "Reach Out To Asia",
  "Silatech",
  "Education Above All Foundation",
  "Qatar Foundation for Social Work",
  "Best Buddies Qatar",
  "Qatar Cancer Society",
  "Sidra Medicine",
  "Ard El Insan",
  "Qatar Society for Rehabilitation of Special Needs",
  "Qatar Diabetes Association",
  "Qatar Genome Programme",
  "Qatar Business Incubation Center",
];

const EXPERTISE = [
  "Climate Policy",
  "Renewable Energy",
  "Water Security",
  "Food Security",
  "Sustainable Development",
  "Public Health",
  "Biomedical Research",
  "Genomics",
  "Oncology",
  "Cardiology",
  "Mental Health",
  "Nursing",
  "Education Reform",
  "Higher Education",
  "Early Childhood Education",
  "STEM Education",
  "AI & Data Science",
  "Artificial Intelligence Ethics",
  "Cybersecurity",
  "Robotics",
  "Materials Science",
  "Marine Biology",
  "Islamic Finance",
  "Fintech",
  "Entrepreneurship",
  "Public Policy",
  "International Relations",
  "Human Rights",
  "Gender & Development",
  "Urban Planning",
  "Architecture",
  "Civil Engineering",
  "Cultural Heritage",
  "Media & Journalism",
  "Sports Science",
];

const TAGS: Record<string, string[]> = {
  "Strategic Initiative": [
    "Qatar National Vision 2030",
    "Grand Challenge: Water",
    "Grand Challenge: Energy",
    "Research & Development",
    "Innovation Ecosystem",
  ],
  Theme: [
    "Women in Tech",
    "Climate",
    "Sustainability",
    "Digital Transformation",
    "Health & Wellbeing",
    "Education",
    "Culture & Heritage",
    "Sports",
  ],
  Demographic: ["Youth", "Alumni", "Women Leaders", "Early-Career"],
};

const MALE_FIRST = [
  "Ahmed", "Mohammed", "Ali", "Khalid", "Hamad", "Jassim", "Nasser", "Abdullah",
  "Youssef", "Faisal", "Tamim", "Saud", "Rashid", "Saad", "Hassan", "Omar",
  "Salem", "Fahad", "Majed", "Talal", "Ibrahim", "Mansoor", "Ghanim", "Nawaf",
];
const FEMALE_FIRST = [
  "Aisha", "Fatima", "Maryam", "Noora", "Sara", "Hessa", "Amna", "Latifa",
  "Reem", "Shaikha", "Dana", "Muna", "Alanoud", "Wadha", "Hind", "Buthaina",
  "Moza", "Lolwa", "Ghalia", "Noor", "Sheikha", "Aljazi", "Munira", "Rawdha",
];
const QATARI_LAST = [
  "Al-Thani", "Al-Kuwari", "Al-Marri", "Al-Sulaiti", "Al-Attiyah", "Al-Mannai",
  "Al-Naimi", "Al-Hajri", "Al-Ansari", "Al-Emadi", "Al-Mohannadi", "Al-Kubaisi",
  "Al-Dosari", "Al-Ghanim", "Al-Misnad", "Al-Jaber", "Al-Sada", "Al-Boainain",
  "Al-Khater", "Al-Muftah", "Al-Nuaimi", "Al-Malki", "Al-Suwaidi", "Al-Kaabi",
];
const INTL_MALE = ["James", "Daniel", "Rajesh", "Wei", "Kwame", "Carlos", "Henrik", "Omar", "Aditya", "Marco", "Sang-woo", "Tariq", "Peter", "Ahmad"];
const INTL_FEMALE = ["Emily", "Sofia", "Priya", "Mei", "Amara", "Isabella", "Ingrid", "Layla", "Ananya", "Giulia", "Ji-woo", "Nadia", "Claire", "Yasmin"];
const INTL_LAST = ["Anderson", "Fernandez", "Sharma", "Chen", "Mensah", "Rossi", "Larsen", "Khan", "Patel", "Müller", "Kim", "Haddad", "O'Brien", "Nakamura"];

const HONORIFICS_ACADEMIC = ["Dr.", "Prof."];
const ROLES = [
  "Undersecretary", "Director-General", "Assistant Undersecretary", "Senior Advisor",
  "Head of Strategy", "Director of Research", "Chief Executive Officer", "Board Member",
  "Chairperson", "Policy Advisor", "Programme Director", "Professor", "Associate Professor",
  "Research Fellow", "Consultant", "Head of Partnerships", "Senior Economist",
  "Chief Medical Officer", "Dean", "Head of Sustainability",
];
const REGIONS_LOCAL = ["Doha", "Al Rayyan", "Lusail", "Education City", "Al Wakrah"];
const REGIONS_INTL = ["MENA", "Gulf", "Europe", "North America", "South Asia", "East Asia", "Sub-Saharan Africa"];
const COUNTRIES_INTL = ["United Kingdom", "United States", "India", "France", "Germany", "Egypt", "Jordan", "Lebanon", "Singapore", "South Korea", "Kenya", "Italy"];

const INTERACTION_TYPES: InteractionType[] = ["SPEAKER", "CONSULTANT", "PANELIST", "ADVISOR", "GRANTEE", "PARTNER"];
const POSITION_TYPES: PositionType[] = ["BOARD_SEAT", "LEADERSHIP", "ADVISORY", "OTHER"];

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 24);
}

async function main() {
  const [wise, rnd, superUser, statuses] = await Promise.all([
    prisma.qFEntity.findUnique({ where: { slug: "wise" } }),
    prisma.qFEntity.findUnique({ where: { slug: "rnd" } }),
    prisma.user.findUnique({ where: { email: "super@qf.test" } }),
    prisma.mappingStatus.findMany({ where: { isActive: true }, orderBy: { order: "asc" } }),
  ]);
  if (!wise || !rnd || !superUser) throw new Error("Base seed missing. Run `npm run db:seed` first");
  const entityIds = [wise.id, rnd.id];
  const createdById = superUser.id;

  // 1) Purge existing directory + succession content (test/junk data).
  console.log("purging existing directory content…");
  await prisma.positionMapping.deleteMany({});
  await prisma.position.deleteMany({});
  await prisma.personExpertise.deleteMany({});
  await prisma.affiliation.deleteMany({});
  await prisma.tagAssignment.deleteMany({});
  await prisma.interaction.deleteMany({});
  await prisma.accessGrant.deleteMany({});
  await prisma.importRow.deleteMany({});
  await prisma.importBatch.deleteMany({});
  await prisma.person.deleteMany({});
  await prisma.organization.deleteMany({});

  // Remove leftover "Test …" taxonomy entries created by e2e runs.
  await prisma.tag.deleteMany({
    where: {
      OR: [{ name: { startsWith: "Test " } }, { category: { name: { startsWith: "Test " } } }],
    },
  });
  await prisma.tagCategory.deleteMany({ where: { name: { startsWith: "Test " } } });
  await prisma.expertise.deleteMany({ where: { name: { startsWith: "Test " } } });

  // 2) Expertise + tags taxonomy.
  console.log("seeding taxonomy…");
  for (const name of EXPERTISE) {
    await prisma.expertise.upsert({ where: { name }, update: {}, create: { name } });
  }
  const categoryIdByName: Record<string, string> = {};
  for (const [category, tags] of Object.entries(TAGS)) {
    const cat = await prisma.tagCategory.upsert({
      where: { name: category },
      update: {},
      create: { name: category },
    });
    categoryIdByName[category] = cat.id;
    for (const name of tags) {
      await prisma.tag.upsert({
        where: { categoryId_name: { categoryId: cat.id, name } },
        update: {},
        create: { name, categoryId: cat.id },
      });
    }
  }
  const allExpertise = await prisma.expertise.findMany({ select: { id: true, name: true } });
  const allTags = await prisma.tag.findMany({ select: { id: true } });

  // 3) Organizations.
  console.log("creating organizations…");
  const orgData: Prisma.OrganizationCreateManyInput[] = [];
  const addOrg = (name: string, type: OrgType, intl: boolean, desc: string) => {
    orgData.push({
      name,
      type,
      locationType: intl ? "INTERNATIONAL" : "LOCAL",
      country: "Qatar",
      region: pick(REGIONS_LOCAL),
      website: `https://www.${slugify(name)}.qa`,
      primaryContact: `info@${slugify(name)}.qa`,
      description: desc,
      createdById,
      ownerEntityId: pick(entityIds),
    });
  };
  for (const name of GOV)
    addOrg(name, "GOVERNMENT_BODY", false,
      `${name} is a Qatari government body engaged with Qatar Foundation on national development, research and community programmes.`);
  for (const u of UNI)
    addOrg(u.name, "UNIVERSITY", u.intl,
      `${u.name} is a leading institution in Qatar's higher-education landscape, partnering with Qatar Foundation on research and talent development.`);
  for (const name of NGO)
    addOrg(name, "NGO", false,
      `${name} is a Qatar-based non-profit collaborating with Qatar Foundation on social impact and community initiatives.`);
  await prisma.organization.createMany({ data: orgData });
  const orgs = await prisma.organization.findMany({ select: { id: true, name: true } });

  // 4) People.
  console.log("creating 300 people…");
  const N = 300;
  const peopleData: Prisma.PersonCreateManyInput[] = [];
  const emailSeen = new Set<string>();
  for (let i = 0; i < N; i++) {
    const isFemale = chance(0.42);
    const isLocal = chance(0.7);
    const gender: Gender = isFemale ? "FEMALE" : chance(0.97) ? "MALE" : "PREFER_NOT_TO_SAY";
    let first: string, last: string;
    if (isLocal) {
      first = pick(isFemale ? FEMALE_FIRST : MALE_FIRST);
      last = pick(QATARI_LAST);
    } else {
      first = pick(isFemale ? INTL_FEMALE : INTL_MALE);
      last = pick(INTL_LAST);
    }
    const fullName = `${first} ${last}`;
    const honorific = chance(0.55) ? pick(HONORIFICS_ACADEMIC) : chance(0.15) ? "H.E." : isFemale ? "Ms." : "Mr.";
    const region = isLocal ? pick(REGIONS_LOCAL) : pick(REGIONS_INTL);
    const country = isLocal ? "Qatar" : pick(COUNTRIES_INTL);
    const exps = pickSome(allExpertise, 2, 4);
    let email = `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "") + `@example.qa`;
    let n = 1;
    while (emailSeen.has(email)) email = `${first}.${last}`.toLowerCase().replace(/[^a-z.]/g, "") + `${n++}@example.qa`;
    emailSeen.add(email);
    const she = isFemale ? "She" : "He";
    const her = isFemale ? "her" : "his";
    const bio =
      `${honorific} ${fullName} is a ${pick(ROLES).toLowerCase()} specializing in ${exps.map((e) => e.name).slice(0, 2).join(" and ")}. ` +
      `Based in ${region}, ${isFemale ? "she" : "he"} has partnered with Qatar Foundation on ${pick(TAGS.Theme).toLowerCase()} and regional capacity-building.`;
    const years = 8 + Math.floor(Math.random() * 22);
    const resume =
      `${honorific} ${fullName} is a senior ${pick(ROLES).toLowerCase()} with ${years} years of experience across ${isLocal ? "Qatar and the Gulf" : `${region} and the wider MENA region`}.\n\n` +
      `Focus areas: ${exps.map((e) => e.name).join(", ")}. ${she} has led cross-sector programmes, advised on national strategy under Qatar National Vision 2030, and represented ${her} institution at international forums including WISE and the Doha Forum.\n\n` +
      `Education: advanced degrees in ${pick(exps).name} and allied disciplines. Fluent in Arabic and English; working knowledge of ${pick(["French", "Spanish", "Mandarin", "Urdu", "Turkish"])}.`;
    const notes =
      `Introduced through Qatar Foundation ${pick(TAGS.Theme).toLowerCase()} programming. Well-connected across ${region}; responsive and collaborative. Flagged for ${pick(TAGS["Strategic Initiative"])}.`;
    const handle = `${first}-${last}`.toLowerCase().replace(/[^a-z]+/g, "-");
    const linkedinUrl = `https://www.linkedin.com/in/${handle}-${1000 + i}`;
    const locationType: LocationType = isLocal ? "LOCAL" : "INTERNATIONAL";
    peopleData.push({
      fullName,
      honorific,
      gender,
      primaryEmail: email,
      phone: `+974 ${3 + Math.floor(Math.random() * 5)}${Math.floor(1000000 + Math.random() * 8999999)}`,
      locationType,
      country,
      region,
      bio,
      resume,
      notes,
      linkedinUrl,
      status: "ACTIVE",
      createdById,
      ownerEntityId: pick(entityIds),
    });
  }
  await prisma.person.createMany({ data: peopleData });
  const people = await prisma.person.findMany({
    select: { id: true, gender: true, region: true, primaryEmail: true },
  });

  // 5) Relations: expertise, affiliations, interactions, tags.
  console.log("linking expertise, affiliations, interactions, tags…");
  const personExpertise: Prisma.PersonExpertiseCreateManyInput[] = [];
  const affiliations: Prisma.AffiliationCreateManyInput[] = [];
  const interactions: Prisma.InteractionCreateManyInput[] = [];
  const tagAssignments: Prisma.TagAssignmentCreateManyInput[] = [];

  for (const p of people) {
    for (const e of pickSome(allExpertise, 3, 6)) {
      personExpertise.push({ personId: p.id, expertiseId: e.id });
    }
    // 2–4 affiliations, most recent current, the rest past (career history).
    const orgPicks = pickSome(orgs, 2, 4);
    orgPicks.forEach((org, idx) => {
      const current = idx === 0; // first is current
      const start = yearsAgo(2 + idx * 3 + Math.floor(Math.random() * 4));
      affiliations.push({
        personId: p.id,
        organizationId: org.id,
        role: pick(ROLES),
        startDate: start,
        endDate: current ? null : yearsAgo(1 + idx + Math.floor(Math.random() * 2)),
        isCurrent: current,
      });
    });
    // QF interactions for ~90% (2–4 touchpoints).
    if (chance(0.9)) {
      const count = 2 + Math.floor(Math.random() * 3);
      for (let k = 0; k < count; k++) {
        const type = pick(INTERACTION_TYPES);
        interactions.push({
          subjectType: "PERSON",
          subjectId: p.id,
          qfEntityId: pick(entityIds),
          type,
          title:
            type === "SPEAKER"
              ? `WISE ${2018 + Math.floor(Math.random() * 7)} keynote`
              : `${type[0]}${type.slice(1).toLowerCase()} engagement · ${pick(TAGS.Theme)}`,
          description: `${type[0]}${type.slice(1).toLowerCase()} collaboration with Qatar Foundation on ${pick(EXPERTISE).toLowerCase()}.`,
          startDate: yearsAgo(Math.floor(Math.random() * 7)),
          relatedTagIds: [],
          recordedById: createdById,
        });
      }
    }
    // Tags for ~85% (2–5 each).
    if (chance(0.85)) {
      for (const t of pickSome(allTags, 2, 5)) {
        tagAssignments.push({
          tagId: t.id,
          subjectType: "PERSON",
          subjectId: p.id,
          assignedById: createdById,
        });
      }
    }
  }
  // Dedupe personExpertise (unique [personId, expertiseId]).
  const seenPE = new Set<string>();
  const dedupPE = personExpertise.filter((r) => {
    const k = `${r.personId}:${r.expertiseId}`;
    if (seenPE.has(k)) return false;
    seenPE.add(k);
    return true;
  });
  await prisma.personExpertise.createMany({ data: dedupPE, skipDuplicates: true });
  await prisma.affiliation.createMany({ data: affiliations });
  await prisma.interaction.createMany({ data: interactions });
  await prisma.tagAssignment.createMany({ data: tagAssignments });

  // 6) Succession positions with candidates.
  console.log("creating positions + candidate mappings…");
  if (statuses.length) {
    const POSITIONS = [
      "Strategic Advisory Board Seat",
      "Research Council Chair",
      "Sustainability Leadership Council",
      "Health Innovation Advisory Seat",
      "Education Policy Board Member",
      "Digital Transformation Advisor",
      "Women in Leadership Council Seat",
      "Islamic Finance Advisory Board",
    ];
    const peopleIds = people.map((p) => p.id);
    for (const title of POSITIONS) {
      const pos = await prisma.position.create({
        data: {
          qfEntityId: pick(entityIds),
          title,
          type: pick(POSITION_TYPES),
          description: `${title}. A key succession seat registered by Qatar Foundation.`,
          criteria: `Senior leadership experience and expertise in ${pick(EXPERTISE)}; strong record of QF collaboration.`,
          status: pick(["OPEN", "WATCHING", "FILLED"] as PositionStatus[]),
          createdById,
        },
      });
      const candidates = pickSome(peopleIds, 3, 6);
      await prisma.positionMapping.createMany({
        data: candidates.map((personId) => ({
          positionId: pos.id,
          personId,
          statusId: pick(statuses).id,
          mappedById: createdById,
        })),
        skipDuplicates: true,
      });
    }
  }

  const [pc, oc, ac, ic] = await Promise.all([
    prisma.person.count(),
    prisma.organization.count(),
    prisma.affiliation.count(),
    prisma.interaction.count(),
  ]);
  console.log(`\nDemo dataset ready: ${pc} people, ${oc} organizations, ${ac} affiliations, ${ic} QF interactions.`);
}

main()
  .then(() => prisma.$disconnect())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
