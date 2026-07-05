import { prisma } from "@/lib/db/prisma";
import { listThemes } from "@/lib/themes/queries";

export type ThemeGap = { name: string; experts: number; severity: "high" | "medium" };
export type ExpertiseGap = { name: string; experts: number };

export type PortfolioGaps = {
  themeGaps: ThemeGap[];
  expertiseGaps: ExpertiseGap[];
  leastCoveredThemes: { name: string; count: number }[];
};

// Skill-gap analysis across the portfolio (R4). Two lenses: strategic themes
// with thin expert coverage, and expertise areas in the taxonomy that almost no
// one covers. Forward-looking input for where QF should recruit or engage.
export async function getPortfolioGaps(): Promise<PortfolioGaps> {
  const [themes, expertiseAll, expUsage] = await Promise.all([
    listThemes(),
    prisma.expertise.findMany({ select: { id: true, name: true } }),
    prisma.personExpertise.groupBy({ by: ["expertiseId"], _count: { _all: true } }),
  ]);

  const usage = new Map(expUsage.map((u) => [u.expertiseId, u._count._all]));

  const themeGaps: ThemeGap[] = themes
    .map((th) => ({ name: th.name, experts: th.people }))
    .filter((th) => th.experts <= 5)
    .map((th) => ({ ...th, severity: (th.experts <= 2 ? "high" : "medium") as "high" | "medium" }))
    .sort((a, b) => a.experts - b.experts)
    .slice(0, 8);

  const expertiseGaps: ExpertiseGap[] = expertiseAll
    .map((e) => ({ name: e.name, experts: usage.get(e.id) ?? 0 }))
    .filter((e) => e.experts <= 1)
    .sort((a, b) => a.experts - b.experts)
    .slice(0, 10);

  // Least-covered strategic themes (ascending), for a coverage-depth chart.
  const leastCoveredThemes = themes
    .map((th) => ({ name: th.name, count: th.people }))
    .sort((a, b) => a.count - b.count)
    .slice(0, 8);

  return { themeGaps, expertiseGaps, leastCoveredThemes };
}
