import { prisma } from "@/lib/db/prisma";
import { scorePerson, COMPLETENESS_DIMENSIONS } from "@/lib/validation/score";
import { visiblePersonWhere, type Viewer } from "@/lib/access/visibility";

// Institutional data-quality benchmarks (P2.5). Targets the directory is held
// to; the data-health view scores the shared record set against them.
export const BENCHMARKS = {
  completeness: 80, // avg profile completeness %
  validation: 60, // share of profiles verified %
  email: 90, // share with an email %
  freshness: 70, // share updated within the freshness window %
} as const;

const FRESH_DAYS = 180;

export type BenchmarkRow = {
  key: keyof typeof BENCHMARKS;
  actual: number;
  target: number;
  meets: boolean;
};

export type DataHealth = {
  total: number;
  avgCompleteness: number;
  distribution: { bucket: string; count: number }[]; // completeness bands
  dimensionFill: { key: string; pct: number }[]; // per-dimension fill rate
  benchmarks: BenchmarkRow[];
};

// Score the shared directory against the benchmarks and summarise its health.
export async function getDataHealth(viewer?: Viewer): Promise<DataHealth> {
  const people = await prisma.person.findMany({
    where: { deletedAt: null, status: "ACTIVE", ...(await visiblePersonWhere(viewer)) },
    select: {
      primaryEmail: true,
      phone: true,
      bio: true,
      linkedinUrl: true,
      country: true,
      validationStatus: true,
      updatedAt: true,
      affiliations: { where: { isCurrent: true }, select: { id: true }, take: 1 },
      expertise: { select: { id: true }, take: 1 },
    },
  });

  const total = people.length;
  const bands = { "0–25": 0, "26–50": 0, "51–75": 0, "76–100": 0 };
  const fillCount: Record<string, number> = Object.fromEntries(
    COMPLETENESS_DIMENSIONS.map((d) => [d, 0]),
  );
  let completenessSum = 0;
  let verified = 0;
  let withEmail = 0;
  let fresh = 0;
  const freshCutoff = Date.now() - FRESH_DAYS * 24 * 60 * 60 * 1000;

  for (const p of people) {
    const c = scorePerson({
      primaryEmail: p.primaryEmail,
      phone: p.phone,
      bio: p.bio,
      linkedinUrl: p.linkedinUrl,
      country: p.country,
      hasCurrentAffiliation: p.affiliations.length > 0,
      hasExpertise: p.expertise.length > 0,
    });
    completenessSum += c.score;
    if (c.score <= 25) bands["0–25"] += 1;
    else if (c.score <= 50) bands["26–50"] += 1;
    else if (c.score <= 75) bands["51–75"] += 1;
    else bands["76–100"] += 1;

    const missing = new Set(c.missing);
    for (const d of COMPLETENESS_DIMENSIONS) if (!missing.has(d)) fillCount[d] += 1;

    if (p.validationStatus === "VERIFIED") verified += 1;
    if (p.primaryEmail) withEmail += 1;
    if (new Date(p.updatedAt).getTime() >= freshCutoff) fresh += 1;
  }

  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const avgCompleteness = total ? Math.round(completenessSum / total) : 0;

  const benchmarks: BenchmarkRow[] = [
    { key: "completeness", actual: avgCompleteness, target: BENCHMARKS.completeness },
    { key: "validation", actual: pct(verified), target: BENCHMARKS.validation },
    { key: "email", actual: pct(withEmail), target: BENCHMARKS.email },
    { key: "freshness", actual: pct(fresh), target: BENCHMARKS.freshness },
  ].map((b) => ({ ...b, meets: b.actual >= b.target })) as BenchmarkRow[];

  return {
    total,
    avgCompleteness,
    distribution: Object.entries(bands).map(([bucket, count]) => ({ bucket, count })),
    dimensionFill: COMPLETENESS_DIMENSIONS.map((d) => ({ key: d, pct: pct(fillCount[d]) })),
    benchmarks,
  };
}
