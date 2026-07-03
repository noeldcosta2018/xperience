/**
 * Talent-intelligence data. ADDITIVE (does not purge):
 *   1. Backfills every existing person with publicationCount, engagementCount
 *      (= their QF interactions), openToEngage, and inferred skills so the
 *      briefing panel works for anyone.
 *   2. Inserts a set of crafted AI / health / knowledge-graph experts (QCRI,
 *      Sidra, HMC…) with real skills, publications and inferred-skill scores so
 *      the natural-language search returns strong, believable matches.
 *
 * Safe to re-run. Run: npx tsx prisma/intelligence-seed.ts
 */
import { PrismaClient, type Gender, type LocationType, type OrgType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

try {
  process.loadEnvFile();
} catch {
  /* env may already be present */
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

function rand(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}
function chance(p: number): boolean {
  return Math.random() < p;
}

type Persona = {
  first: string;
  last: string;
  honorific: string;
  gender: Gender;
  intl: boolean;
  region: string;
  country: string;
  role: string;
  org: string;
  orgType: OrgType;
  skills: string[];
  inferred: [string, number][];
  publications: { title: string; venue: string; year: number }[];
  publicationCount: number;
  engagementCount: number;
  openToEngage: boolean;
  bio: string;
};

const PERSONAS: Persona[] = [
  {
    first: "Layla", last: "Al-Kuwari", honorific: "Dr.", gender: "FEMALE", intl: false,
    region: "Education City", country: "Qatar",
    role: "Principal Scientist, Arabic NLP", org: "Qatar Computing Research Institute",
    orgType: "UNIVERSITY",
    skills: ["Arabic NLP", "Large Language Models", "Speech Recognition", "Arabic Language AI", "Conversational AI"],
    inferred: [["Sovereign LLM evaluation", 91], ["Government chatbot design", 86], ["Low-resource language modelling", 79], ["Arabic NLP", 95], ["Conversational AI", 88]],
    publications: [
      { title: "Evaluating Sovereign Arabic LLMs for Government Services", venue: "ACL", year: 2024 },
      { title: "A Dialectal Arabic Benchmark for Conversational Agents", venue: "EMNLP", year: 2023 },
      { title: "Speech-to-Text for Gulf Arabic in Public-Sector Chatbots", venue: "INTERSPEECH", year: 2023 },
    ],
    publicationCount: 74, engagementCount: 14, openToEngage: true,
    bio: "Dr. Layla Al-Kuwari leads Arabic NLP and sovereign LLM evaluation at QCRI, with hands-on experience designing government-facing Arabic chatbots and dialectal speech systems for the public sector.",
  },
  {
    first: "Reem", last: "Darwish", honorific: "Dr.", gender: "FEMALE", intl: false,
    region: "Education City", country: "Qatar",
    role: "Scientist, Responsible AI", org: "Qatar Computing Research Institute",
    orgType: "UNIVERSITY",
    skills: ["Responsible AI", "Arabic NLP", "LLM Red-Teaming", "Model Risk Assessment", "Artificial Intelligence Ethics"],
    inferred: [["LLM red-teaming", 89], ["AI risk assessment", 84], ["Responsible AI", 92], ["Arabic NLP", 80]],
    publications: [
      { title: "Red-Teaming Arabic Large Language Models for Public Deployment", venue: "NeurIPS", year: 2024 },
      { title: "A Risk Framework for Government Generative-AI Systems", venue: "FAccT", year: 2023 },
    ],
    publicationCount: 41, engagementCount: 9, openToEngage: true,
    bio: "Dr. Reem Darwish strengthens deployment safety through Arabic NLP expertise, LLM red-teaming, and model risk assessment for government contexts.",
  },
  {
    first: "Omar", last: "Al-Ansari", honorific: "Dr.", gender: "MALE", intl: false,
    region: "Education City", country: "Qatar",
    role: "Senior Scientist, Knowledge Graphs", org: "Qatar Computing Research Institute",
    orgType: "UNIVERSITY",
    skills: ["Knowledge Graphs", "Entity Resolution", "Graph Machine Learning", "Data Integration", "Semantic Web"],
    inferred: [["Cross-entity entity resolution", 90], ["Knowledge graph construction", 93], ["Graph ML", 82], ["Data integration", 85]],
    publications: [
      { title: "Building Institutional Knowledge Graphs from Heterogeneous Records", venue: "ISWC", year: 2024 },
      { title: "Entity Resolution Across Government Data Silos", venue: "VLDB", year: 2022 },
    ],
    publicationCount: 63, engagementCount: 11, openToEngage: true,
    bio: "Dr. Omar Al-Ansari builds large institutional knowledge graphs, specialising in entity resolution and integrating fragmented records across organisations into a single connected graph.",
  },
  {
    first: "Priya", last: "Sharma", honorific: "Dr.", gender: "FEMALE", intl: true,
    region: "South Asia", country: "India",
    role: "Principal Scientist, Clinical Data Science", org: "Sidra Medicine",
    orgType: "NGO",
    skills: ["Clinical Data Science", "Health Informatics", "EHR Analytics", "Machine Learning", "Genomics"],
    inferred: [["EHR / clinical records analytics", 94], ["Predictive clinical modelling", 87], ["Health informatics", 90], ["Machine learning", 83]],
    publications: [
      { title: "Predictive Models on EHR Data for Paediatric Care", venue: "Nature Digital Medicine", year: 2024 },
      { title: "Federated Learning over Hospital Clinical Records", venue: "JAMIA", year: 2023 },
    ],
    publicationCount: 88, engagementCount: 7, openToEngage: false,
    bio: "Dr. Priya Sharma is a clinical data scientist working directly with EHR and clinical records, building predictive models and health-informatics pipelines on real hospital data.",
  },
  {
    first: "Hessa", last: "Al-Mannai", honorific: "Dr.", gender: "FEMALE", intl: false,
    region: "Doha", country: "Qatar",
    role: "Data Scientist, Health Informatics", org: "Hamad Medical Corporation",
    orgType: "GOVERNMENT_BODY",
    skills: ["Health Informatics", "Clinical Data Science", "Predictive Modelling", "EHR Analytics", "Public Health"],
    inferred: [["EHR / clinical records analytics", 88], ["Predictive modelling", 85], ["Health informatics", 89]],
    publications: [
      { title: "Risk Stratification from National EHR Records in Qatar", venue: "The Lancet Digital Health", year: 2024 },
    ],
    publicationCount: 52, engagementCount: 12, openToEngage: true,
    bio: "Dr. Hessa Al-Mannai works with national clinical and EHR records at Hamad Medical Corporation, building predictive health-informatics models to support population health.",
  },
  {
    first: "Ahmed", last: "Al-Sada", honorific: "Mr.", gender: "MALE", intl: false,
    region: "Education City", country: "Qatar",
    role: "Director, AI Strategy", org: "Qatar Computing Research Institute",
    orgType: "UNIVERSITY",
    skills: ["AI Strategy", "Executive Communication", "Applied AI", "Digital Transformation", "AI & Data Science"],
    inferred: [["Executive AI briefings", 92], ["AI use-case framing", 88], ["Stakeholder communication", 90], ["Applied AI", 80]],
    publications: [
      { title: "From Pilot to Policy: Scaling AI in the Public Sector", venue: "Doha Forum Report", year: 2024 },
    ],
    publicationCount: 18, engagementCount: 21, openToEngage: true,
    bio: "Ahmed Al-Sada translates applied AI into executive strategy, regularly presenting AI use cases and roadmaps to leadership and boards across Qatar Foundation entities.",
  },
  {
    first: "Wei", last: "Chen", honorific: "Dr.", gender: "MALE", intl: true,
    region: "East Asia", country: "Singapore",
    role: "Research Scientist, Speech & Dialogue", org: "Qatar Computing Research Institute",
    orgType: "UNIVERSITY",
    skills: ["Speech Recognition", "Dialogue Systems", "Large Language Models", "Conversational AI", "Machine Learning"],
    inferred: [["Conversational AI", 90], ["Speech recognition", 91], ["Dialogue systems", 87]],
    publications: [
      { title: "Multilingual Dialogue Systems for Public Services", venue: "SIGDIAL", year: 2024 },
      { title: "Robust ASR for Code-Switched Arabic-English Speech", venue: "INTERSPEECH", year: 2023 },
    ],
    publicationCount: 69, engagementCount: 6, openToEngage: false,
    bio: "Dr. Wei Chen builds speech-recognition and dialogue systems for multilingual public-service chatbots, including code-switched Arabic-English conversational agents.",
  },
  {
    first: "Nadia", last: "Haddad", honorific: "Dr.", gender: "FEMALE", intl: true,
    region: "MENA", country: "Lebanon",
    role: "Scientist, Natural Language Processing", org: "Qatar Computing Research Institute",
    orgType: "UNIVERSITY",
    skills: ["Arabic NLP", "Machine Translation", "Large Language Models", "Information Retrieval", "Arabic Language AI"],
    inferred: [["Arabic NLP", 92], ["Machine translation", 86], ["Information retrieval", 81]],
    publications: [
      { title: "Neural Machine Translation for Modern Standard Arabic", venue: "ACL", year: 2023 },
    ],
    publicationCount: 57, engagementCount: 8, openToEngage: true,
    bio: "Dr. Nadia Haddad specialises in Arabic NLP, machine translation and retrieval for large language models applied to Arabic-language services.",
  },
  {
    first: "Rashid", last: "Al-Dosari", honorific: "Mr.", gender: "MALE", intl: false,
    region: "Doha", country: "Qatar",
    role: "Lead Engineer, Data Platforms", org: "Qatar Computing Research Institute",
    orgType: "UNIVERSITY",
    skills: ["Data Engineering", "MLOps", "Knowledge Graphs", "Cloud Platforms", "Data Integration"],
    inferred: [["Knowledge graph engineering", 88], ["Data pipelines", 90], ["MLOps", 84]],
    publications: [],
    publicationCount: 9, engagementCount: 5, openToEngage: true,
    bio: "Rashid Al-Dosari engineers the data platforms and pipelines behind large knowledge graphs, integrating records across systems and operationalising ML at scale.",
  },
  {
    first: "Sofia", last: "Rossi", honorific: "Dr.", gender: "FEMALE", intl: true,
    region: "Europe", country: "Italy",
    role: "Principal Investigator, Genomic Medicine", org: "Sidra Medicine",
    orgType: "NGO",
    skills: ["Genomics", "Clinical Data Science", "Bioinformatics", "Machine Learning", "Biomedical Research"],
    inferred: [["Genomic data science", 93], ["Clinical bioinformatics", 88], ["EHR-linked genomics", 82]],
    publications: [
      { title: "Linking Genomic and EHR Data for Precision Medicine", venue: "Cell Genomics", year: 2024 },
    ],
    publicationCount: 96, engagementCount: 10, openToEngage: false,
    bio: "Dr. Sofia Rossi leads genomic-medicine research linking genomic and clinical EHR data, applying machine learning to precision-medicine questions.",
  },
];

async function main() {
  const [rnd, superUser] = await Promise.all([
    prisma.qFEntity.findFirst({ where: { slug: { in: ["rnd", "wise"] } } }),
    prisma.user.findUnique({ where: { email: "super@qf.test" } }),
  ]);
  if (!rnd || !superUser) throw new Error("Base seed missing. Run `npm run db:seed` first.");
  const createdById = superUser.id;

  // ---- 1) Backfill existing people --------------------------------------
  console.log("backfilling existing people…");
  const people = await prisma.person.findMany({
    where: { deletedAt: null },
    select: { id: true, expertise: { select: { expertise: { select: { name: true } } } } },
  });
  const engagementByPerson = new Map<string, number>();
  const grouped = await prisma.interaction.groupBy({
    by: ["subjectId"],
    where: { subjectType: "PERSON", deletedAt: null },
    _count: { _all: true },
  });
  for (const g of grouped) engagementByPerson.set(g.subjectId, g._count._all);

  let backfilled = 0;
  for (const p of people) {
    const engagements = engagementByPerson.get(p.id) ?? 0;
    await prisma.person.update({
      where: { id: p.id },
      data: {
        publicationCount: rand(4, 80),
        engagementCount: engagements,
        openToEngage: chance(0.4),
      },
    });
    const skillNames = p.expertise.map((e) => e.expertise.name).slice(0, 5);
    if (skillNames.length) {
      await prisma.inferredSkill.createMany({
        data: skillNames.map((name) => ({ personId: p.id, name, confidence: rand(68, 95) })),
        skipDuplicates: true,
      });
    }
    backfilled++;
  }
  console.log(`  backfilled ${backfilled} people`);

  // ---- 2) Crafted intelligence personas ---------------------------------
  console.log("seeding crafted AI / health / knowledge-graph personas…");
  const rndEntityId = rnd.id;

  const orgCache = new Map<string, string>();
  async function orgId(name: string, type: OrgType, intl: boolean): Promise<string> {
    if (orgCache.has(name)) return orgCache.get(name)!;
    const existing = await prisma.organization.findFirst({ where: { name } });
    const id =
      existing?.id ??
      (
        await prisma.organization.create({
          data: {
            name, type,
            locationType: intl ? "INTERNATIONAL" : "LOCAL",
            country: "Qatar",
            region: "Education City",
            description: `${name} partners with Qatar Foundation on research and applied programmes.`,
            createdById,
            ownerEntityId: rndEntityId,
          },
        })
      ).id;
    orgCache.set(name, id);
    return id;
  }
  async function expertiseId(name: string): Promise<string> {
    const e = await prisma.expertise.upsert({ where: { name }, update: {}, create: { name } });
    return e.id;
  }

  let created = 0;
  for (const persona of PERSONAS) {
    const fullName = `${persona.first} ${persona.last}`;
    const email = `${persona.first}.${persona.last}`.toLowerCase().replace(/[^a-z.]/g, "") + "@qcri-demo.qa";
    const handle = `${persona.first}-${persona.last}`.toLowerCase().replace(/[^a-z]+/g, "-");
    const phone = `+974 ${rand(30000000, 79999999)}`;
    const linkedinUrl = `https://www.linkedin.com/in/${handle}`;
    const existing = await prisma.person.findFirst({ where: { primaryEmail: email } });
    if (existing) {
      // keep re-runs idempotent, refresh the signal + contact fields
      await prisma.person.update({
        where: { id: existing.id },
        data: {
          publicationCount: persona.publicationCount,
          engagementCount: persona.engagementCount,
          openToEngage: persona.openToEngage,
          phone: existing.phone ?? phone,
          linkedinUrl: existing.linkedinUrl ?? linkedinUrl,
        },
      });
      await prisma.affiliation.updateMany({
        where: { personId: existing.id, isCurrent: true },
        data: { role: persona.role },
      });
      continue;
    }

    const locationType: LocationType = persona.intl ? "INTERNATIONAL" : "LOCAL";
    const person = await prisma.person.create({
      data: {
        fullName,
        honorific: persona.honorific,
        gender: persona.gender,
        primaryEmail: email,
        phone,
        linkedinUrl,
        locationType,
        country: persona.country,
        region: persona.region,
        bio: persona.bio,
        resume: `${persona.honorific} ${fullName}, ${persona.role}, ${persona.org}. ${persona.bio}`,
        publicationCount: persona.publicationCount,
        engagementCount: persona.engagementCount,
        openToEngage: persona.openToEngage,
        status: "ACTIVE",
        createdById,
        ownerEntityId: rndEntityId,
      },
    });

    // skills
    for (const skill of persona.skills) {
      const eid = await expertiseId(skill);
      await prisma.personExpertise.create({ data: { personId: person.id, expertiseId: eid } });
    }
    // current affiliation
    const oid = await orgId(persona.org, persona.orgType, persona.intl);
    await prisma.affiliation.create({
      data: {
        personId: person.id,
        organizationId: oid,
        role: persona.role,
        startDate: new Date("2019-01-01T00:00:00Z"),
        isCurrent: true,
      },
    });
    // publications
    if (persona.publications.length) {
      await prisma.publication.createMany({
        data: persona.publications.map((pub) => ({ personId: person.id, ...pub })),
      });
    }
    // inferred skills
    await prisma.inferredSkill.createMany({
      data: persona.inferred.map(([name, confidence]) => ({ personId: person.id, name, confidence })),
      skipDuplicates: true,
    });
    // a few QF interactions to back the engagement count
    const nInteractions = Math.min(persona.engagementCount, 4);
    for (let k = 0; k < nInteractions; k++) {
      await prisma.interaction.create({
        data: {
          subjectType: "PERSON",
          subjectId: person.id,
          qfEntityId: rndEntityId,
          type: k === 0 ? "SPEAKER" : "CONSULTANT",
          title: k === 0 ? "WISE panel on AI & society" : "QF applied-AI advisory",
          description: `Engagement with Qatar Foundation on ${persona.skills[0]}.`,
          startDate: new Date(`202${3 + (k % 2)}-0${3 + k}-01T00:00:00Z`),
          relatedTagIds: [],
          recordedById: createdById,
        },
      });
    }
    created++;
  }

  const total = await prisma.person.count({ where: { deletedAt: null } });
  console.log(`\nIntelligence seed ready: ${created} personas created, ${backfilled} backfilled, ${total} people total.`);
}

main()
  .then(() => prisma.$disconnect())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
