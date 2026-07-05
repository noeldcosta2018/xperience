import { prisma } from "@/lib/db/prisma";

export type DirectoryHit = {
  id: string;
  name: string;
  expertise: string[];
  region: string | null;
  engagements: number;
  openToEngage: boolean;
  validated: boolean;
};

// Tool the assistant calls to look people up. Tokenised keyword match over name,
// region, country, bio and expertise. Shared data, so no entity scoping.
export async function searchDirectory(query: string, limit = 8): Promise<DirectoryHit[]> {
  const words = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .map((w) => w.trim())
    .filter((w) => w.length > 2)
    .slice(0, 6);
  if (!words.length) return [];

  const OR = words.flatMap((w) => [
    { fullName: { contains: w, mode: "insensitive" as const } },
    { region: { contains: w, mode: "insensitive" as const } },
    { country: { contains: w, mode: "insensitive" as const } },
    { bio: { contains: w, mode: "insensitive" as const } },
    { expertise: { some: { expertise: { name: { contains: w, mode: "insensitive" as const } } } } },
  ]);

  const people = await prisma.person.findMany({
    where: { deletedAt: null, status: "ACTIVE", OR },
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

// A compact directory snapshot the assistant can cite for "how many" questions.
export async function directorySnapshot() {
  const [people, orgs, verified, engagements, positions] = await Promise.all([
    prisma.person.count({ where: { deletedAt: null, status: "ACTIVE" } }),
    prisma.organization.count({ where: { deletedAt: null } }),
    prisma.person.count({ where: { deletedAt: null, validationStatus: "VERIFIED" } }),
    prisma.interaction.count({ where: { deletedAt: null } }),
    prisma.position.count({ where: { status: "OPEN" } }),
  ]);
  return { people, orgs, verified, engagements, openPositions: positions };
}
