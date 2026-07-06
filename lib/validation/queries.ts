import { prisma } from "@/lib/db/prisma";
import { scorePerson } from "@/lib/validation/score";
import { visiblePersonWhere, type Viewer } from "@/lib/access/visibility";

// Resolve the name of the QF entity that validated a profile, for attribution.
export async function getEntityName(id: string | null): Promise<string | null> {
  if (!id) return null;
  const e = await prisma.qFEntity.findUnique({ where: { id }, select: { name: true } });
  return e?.name ?? null;
}

export type ValidationRow = {
  id: string;
  fullName: string;
  status: "UNVERIFIED" | "VERIFIED" | "NEEDS_UPDATE";
  completeness: number;
  missing: string[];
  validatedAt: Date | null;
  validatedByEntityName: string | null;
};

export type ValidationOverview = {
  counts: {
    total: number;
    verified: number;
    needsUpdate: number;
    unverified: number;
    avgCompleteness: number;
    verifiedPct: number;
  };
  queue: ValidationRow[]; // profiles needing attention, worst-completeness first
};

// Directory-wide validation + completeness overview. The queue is every profile
// not yet verified, worst first, so the accountable team works the gaps down.
export async function getValidationOverview(viewer?: Viewer): Promise<ValidationOverview> {
  const [people, entities] = await Promise.all([
    prisma.person.findMany({
      where: { deletedAt: null, status: "ACTIVE", ...(await visiblePersonWhere(viewer)) },
      select: {
        id: true,
        fullName: true,
        primaryEmail: true,
        phone: true,
        bio: true,
        linkedinUrl: true,
        country: true,
        validationStatus: true,
        validatedAt: true,
        validatedByEntityId: true,
        affiliations: { where: { isCurrent: true }, select: { id: true }, take: 1 },
        expertise: { select: { id: true }, take: 1 },
      },
      orderBy: { fullName: "asc" },
    }),
    prisma.qFEntity.findMany({ select: { id: true, name: true } }),
  ]);

  const entityName = new Map(entities.map((e) => [e.id, e.name]));

  const rows: ValidationRow[] = people.map((p) => {
    const c = scorePerson({
      primaryEmail: p.primaryEmail,
      phone: p.phone,
      bio: p.bio,
      linkedinUrl: p.linkedinUrl,
      country: p.country,
      hasCurrentAffiliation: p.affiliations.length > 0,
      hasExpertise: p.expertise.length > 0,
    });
    return {
      id: p.id,
      fullName: p.fullName,
      status: p.validationStatus,
      completeness: c.score,
      missing: c.missing,
      validatedAt: p.validatedAt,
      validatedByEntityName: p.validatedByEntityId
        ? (entityName.get(p.validatedByEntityId) ?? null)
        : null,
    };
  });

  const total = rows.length;
  const verified = rows.filter((r) => r.status === "VERIFIED").length;
  const needsUpdate = rows.filter((r) => r.status === "NEEDS_UPDATE").length;
  const unverified = rows.filter((r) => r.status === "UNVERIFIED").length;
  const avgCompleteness = total
    ? Math.round(rows.reduce((s, r) => s + r.completeness, 0) / total)
    : 0;
  const verifiedPct = total ? Math.round((verified / total) * 100) : 0;

  const queue = rows
    .filter((r) => r.status !== "VERIFIED")
    .sort((a, b) => a.completeness - b.completeness || a.fullName.localeCompare(b.fullName));

  return {
    counts: { total, verified, needsUpdate, unverified, avgCompleteness, verifiedPct },
    queue,
  };
}
