import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { visiblePersonSqlForP, type Viewer } from "@/lib/access/visibility";

// How many people we hand to the ranking model. The full profile of each is
// compact; the model re-ranks and explains the best few.
const POOL = 40;

export type CandidateRecord = Awaited<ReturnType<typeof getCandidatePool>>[number];

// Lexically-ranked candidate pool for a natural-language need. We don't hard
// filter (the model does the real judging) — we surface the most relevant
// profiles by full-text rank, breaking ties by publication volume so
// high-signal experts are always in the pool.
export async function getCandidatePool(query: string, viewer?: Viewer) {
  const q = query.trim();
  const rankExpr = q
    ? Prisma.sql`ts_rank(p."searchVector", plainto_tsquery('simple', ${q}))`
    : Prisma.sql`0`;

  const vis = visiblePersonSqlForP(viewer);
  const visCond = vis ? Prisma.sql`AND ${vis}` : Prisma.empty;
  const ranked = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT p.id, ${rankExpr} AS rank
    FROM "Person" p
    WHERE p."deletedAt" IS NULL AND p."status" = 'ACTIVE' ${visCond}
    ORDER BY rank DESC, p."publicationCount" DESC, p."engagementCount" DESC
    LIMIT ${POOL}
  `);
  const ids = ranked.map((r) => r.id);
  if (!ids.length) return [];

  const people = await prisma.person.findMany({
    where: { id: { in: ids } },
    include: {
      affiliations: {
        where: { isCurrent: true },
        include: { organization: { select: { name: true } } },
        take: 1,
      },
      expertise: { include: { expertise: { select: { name: true } } } },
      publications: { orderBy: [{ year: "desc" }], take: 6 },
      inferredSkills: { orderBy: { confidence: "desc" } },
    },
  });

  const order = new Map(ids.map((id, i) => [id, i]));
  return people.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

// Display shape sent to the client for a match (no sensitive/protected fields).
export type MatchPerson = {
  id: string;
  fullName: string;
  honorific: string | null;
  headline: string; // "Role — Org"
  org: string | null;
  region: string | null;
  photoUrl: string | null;
  gender: string | null; // used only for avatar tint, never for matching
  skills: string[];
  publicationCount: number;
  engagementCount: number;
  openToEngage: boolean;
  inferredSkills: { name: string; confidence: number }[];
  // Contact channels for reaching out (shown to authenticated users; never part
  // of the matching signal).
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
};

export function toMatchPerson(p: CandidateRecord): MatchPerson {
  const current = p.affiliations[0];
  const role = current?.role ?? null;
  const org = current?.organization.name ?? null;
  const headline = [role, org].filter(Boolean).join(" · ");
  return {
    id: p.id,
    fullName: p.fullName,
    honorific: p.honorific,
    headline,
    org,
    region: p.region,
    photoUrl: p.photoUrl,
    gender: p.gender,
    skills: p.expertise.map((e) => e.expertise.name),
    publicationCount: p.publicationCount,
    engagementCount: p.engagementCount,
    openToEngage: p.openToEngage,
    inferredSkills: p.inferredSkills.map((s) => ({ name: s.name, confidence: s.confidence })),
    email: p.primaryEmail,
    phone: p.phone,
    linkedinUrl: p.linkedinUrl,
  };
}

// Compact, de-identified profile handed to the model for ranking. Protected /
// sensitive attributes (gender, email, phone, private notes) are deliberately
// excluded from the matching signal — see docs/access-control.md & decisions.md.
export type CandidateSignal = {
  id: string;
  name: string;
  headline: string;
  region: string | null;
  skills: string[];
  bio: string;
  publications: string[];
  publicationCount: number;
  engagementCount: number;
};

function truncate(s: string | null, n: number): string {
  if (!s) return "";
  return s.length > n ? s.slice(0, n) + "…" : s;
}

export function toCandidateSignal(p: CandidateRecord): CandidateSignal {
  const current = p.affiliations[0];
  const headline = [current?.role, current?.organization.name].filter(Boolean).join(" · ");
  return {
    id: p.id,
    name: `${p.honorific ? p.honorific + " " : ""}${p.fullName}`,
    headline,
    region: p.region,
    skills: p.expertise.map((e) => e.expertise.name),
    bio: truncate(p.bio ?? p.resume, 420),
    publications: p.publications.map((pub) => pub.title),
    publicationCount: p.publicationCount,
    engagementCount: p.engagementCount,
  };
}
