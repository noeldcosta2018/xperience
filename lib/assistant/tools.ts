import { prisma } from "@/lib/db/prisma";
import { visiblePersonWhere, type Viewer } from "@/lib/access/visibility";

export type DirectoryHit = {
  id: string;
  name: string;
  expertise: string[];
  region: string | null;
  engagements: number;
  openToEngage: boolean;
  validated: boolean;
};

const STOP = new Set([
  "the", "and", "who", "are", "how", "many", "for", "with", "people", "person",
  "there", "what", "does", "any", "have", "has", "that", "this", "directory",
  "all", "our", "list", "show", "give", "tell",
]);

// Tokenise a query into keywords, adding stemmed forms so plurals and agent
// nouns match: "doctors" -> "doctor", "researchers" -> "research" (which matches
// roles like "Research Scientist"), "engineers" -> "engine".
export function tokenize(query: string): string[] {
  const words = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !STOP.has(w));
  const out = new Set<string>();
  for (const w of words) {
    out.add(w);
    if (w.endsWith("ies") && w.length > 4) out.add(w.slice(0, -3) + "y");
    else if (w.endsWith("ers") && w.length > 5) out.add(w.slice(0, -3));
    else if (w.endsWith("er") && w.length > 4) out.add(w.slice(0, -2));
    else if (w.endsWith("es") && w.length > 4) out.add(w.slice(0, -2));
    else if (w.endsWith("s") && w.length > 3) out.add(w.slice(0, -1));
  }
  return [...out].slice(0, 8);
}

// Match keywords over name, honorific, region, country, bio, expertise, and
// current/past affiliation role (so job titles like "researcher" match too).
function buildOr(words: string[]) {
  return words.flatMap((w) => [
    { fullName: { contains: w, mode: "insensitive" as const } },
    { honorific: { contains: w, mode: "insensitive" as const } },
    { region: { contains: w, mode: "insensitive" as const } },
    { country: { contains: w, mode: "insensitive" as const } },
    { bio: { contains: w, mode: "insensitive" as const } },
    { expertise: { some: { expertise: { name: { contains: w, mode: "insensitive" as const } } } } },
    { affiliations: { some: { role: { contains: w, mode: "insensitive" as const } } } },
  ]);
}

// Tool the assistant calls to look people up. Entity-scoped: an entity only
// sees experts linked to it (SUPER_ADMIN sees all).
export async function searchDirectory(query: string, limit = 8, viewer?: Viewer): Promise<DirectoryHit[]> {
  const words = tokenize(query);
  if (!words.length) return [];

  const people = await prisma.person.findMany({
    where: { deletedAt: null, status: "ACTIVE", AND: [{ OR: buildOr(words) }, await visiblePersonWhere(viewer)] },
    include: { expertise: { include: { expertise: { select: { name: true } } } } },
    orderBy: [{ validationStatus: "asc" }, { engagementCount: "desc" }],
    take: limit,
  });

  return people.map((p) => ({
    id: p.id,
    name: p.fullName,
    expertise: p.expertise.map((e) => e.expertise.name),
    region: p.region,
    engagements: p.engagementCount,
    openToEngage: p.openToEngage,
    validated: p.validationStatus === "VERIFIED",
  }));
}

// Count active people matching a keyword (role, expertise, name, bio). Used for
// "how many X are there" questions. Empty query returns the total headcount.
export async function countPeople(query: string, viewer?: Viewer): Promise<{ query: string; count: number }> {
  const words = tokenize(query);
  const vis = await visiblePersonWhere(viewer);
  const where = {
    deletedAt: null,
    status: "ACTIVE" as const,
    AND: [...(words.length ? [{ OR: buildOr(words) }] : []), vis],
  };
  const count = await prisma.person.count({ where });
  return { query, count };
}

// A compact directory snapshot the assistant can cite for "how many" questions.
// People counts are entity-scoped; organizations stay shared.
export async function directorySnapshot(viewer?: Viewer) {
  const vis = await visiblePersonWhere(viewer);
  const [people, orgs, verified, engagements, positions] = await Promise.all([
    prisma.person.count({ where: { deletedAt: null, status: "ACTIVE", AND: [vis] } }),
    prisma.organization.count({ where: { deletedAt: null } }),
    prisma.person.count({ where: { deletedAt: null, validationStatus: "VERIFIED", AND: [vis] } }),
    prisma.interaction.count({ where: { deletedAt: null } }),
    prisma.position.count({ where: { status: "OPEN" } }),
  ]);
  return { people, orgs, verified, engagements, openPositions: positions };
}
