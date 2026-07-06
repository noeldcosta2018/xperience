import { prisma } from "@/lib/db/prisma";
import { scorePerson } from "@/lib/validation/score";
import { visiblePersonWhere, type Viewer } from "@/lib/access/visibility";

export type CompareColumn = {
  id: string;
  fullName: string;
  honorific: string | null;
  region: string | null;
  country: string | null;
  locationType: string;
  role: string | null;
  org: string | null;
  expertise: string[];
  validationStatus: "UNVERIFIED" | "VERIFIED" | "NEEDS_UPDATE";
  completeness: number;
  engagementCount: number;
  publicationCount: number;
  openToEngage: boolean;
  email: string | null;
  phone: string | null;
  linkedinUrl: string | null;
  readiness: number; // heuristic decision-support signal, 0-100
};

// A blended "readiness" signal for decision support: how ready this person is to
// be put forward. Completeness of record, institutional validation, QF history,
// availability, and breadth of expertise. No protected attributes.
function readiness(input: {
  completeness: number;
  validated: boolean;
  openToEngage: boolean;
  engagementCount: number;
  expertiseCount: number;
}): number {
  let r = Math.round(input.completeness * 0.4); // up to 40
  if (input.validated) r += 15;
  if (input.openToEngage) r += 10;
  r += Math.min(15, input.engagementCount * 3); // up to 15
  r += Math.min(20, input.expertiseCount * 4); // up to 20
  return Math.max(0, Math.min(100, r));
}

// Side-by-side comparison of several people, in the requested order.
export async function getComparison(ids: string[], viewer?: Viewer): Promise<CompareColumn[]> {
  const unique = [...new Set(ids)].filter(Boolean);
  if (!unique.length) return [];

  const people = await prisma.person.findMany({
    where: { id: { in: unique }, deletedAt: null, AND: [await visiblePersonWhere(viewer)] },
    include: {
      expertise: { include: { expertise: { select: { name: true } } } },
      affiliations: {
        where: { isCurrent: true },
        include: { organization: { select: { name: true } } },
        take: 1,
      },
    },
  });

  const byId = new Map(people.map((p) => [p.id, p]));
  return unique
    .map((id) => byId.get(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map((p) => {
      const cur = p.affiliations[0];
      const completeness = scorePerson({
        primaryEmail: p.primaryEmail,
        phone: p.phone,
        bio: p.bio,
        linkedinUrl: p.linkedinUrl,
        country: p.country,
        hasCurrentAffiliation: p.affiliations.length > 0,
        hasExpertise: p.expertise.length > 0,
      }).score;
      const expertise = p.expertise.map((e) => e.expertise.name);
      return {
        id: p.id,
        fullName: p.fullName,
        honorific: p.honorific,
        region: p.region,
        country: p.country,
        locationType: p.locationType,
        role: cur?.role ?? null,
        org: cur?.organization.name ?? null,
        expertise,
        validationStatus: p.validationStatus,
        completeness,
        engagementCount: p.engagementCount,
        publicationCount: p.publicationCount,
        openToEngage: p.openToEngage,
        email: p.primaryEmail,
        phone: p.phone,
        linkedinUrl: p.linkedinUrl,
        readiness: readiness({
          completeness,
          validated: p.validationStatus === "VERIFIED",
          openToEngage: p.openToEngage,
          engagementCount: p.engagementCount,
          expertiseCount: expertise.length,
        }),
      };
    });
}
