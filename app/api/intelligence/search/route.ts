import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth/session";
import { getCandidatePool, toCandidateSignal, toMatchPerson } from "@/lib/intelligence/candidates";
import { rankMatches } from "@/lib/intelligence/match";
import { writeAudit } from "@/lib/audit";
import { getLocale } from "@/lib/i18n/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// Natural-language talent search. Retrieves a candidate pool, has the model (or
// local scorer) rank + explain the best fits, and returns display-ready matches.
// Every run is audited (protected attributes never enter the ranking signal).
export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let query = "";
  try {
    const body = (await req.json()) as { query?: unknown };
    query = (body.query ?? "").toString().trim();
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  if (!query) return NextResponse.json({ error: "Empty query" }, { status: 400 });
  if (query.length > 300) query = query.slice(0, 300);

  const locale = await getLocale();
  const pool = await getCandidatePool(query, { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId });
  const { matches, live } = await rankMatches(query, pool.map(toCandidateSignal), 6, locale);

  const byId = new Map(pool.map((p) => [p.id, p]));
  const results = matches
    .map((m) => {
      const rec = byId.get(m.id);
      if (!rec) return null;
      return {
        person: toMatchPerson(rec),
        matchPercent: m.matchPercent,
        rationale: m.rationale,
        highlightSkills: m.highlightSkills,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  await writeAudit({
    userId: ctx.userId,
    qfEntityId: ctx.qfEntityId,
    action: "UPDATE",
    resourceType: "TalentSearch",
    resourceId: query.slice(0, 120),
    after: {
      query,
      live,
      ranked: matches.map((m) => ({ personId: m.id, matchPercent: m.matchPercent })),
    },
  });

  return NextResponse.json({ query, live, matches: results });
}
