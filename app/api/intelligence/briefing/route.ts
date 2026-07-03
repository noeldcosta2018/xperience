import { getSessionContext } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { streamBriefing, type BriefingInput } from "@/lib/intelligence/briefing";
import { getLocale } from "@/lib/i18n/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// Streams a short executive briefing for one person against the search need.
export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });

  let personId = "";
  let query = "";
  try {
    const body = (await req.json()) as { personId?: unknown; query?: unknown };
    personId = (body.personId ?? "").toString();
    query = (body.query ?? "").toString().slice(0, 300);
  } catch {
    return new Response("Invalid body", { status: 400 });
  }
  if (!personId) return new Response("Missing personId", { status: 400 });

  const p = await prisma.person.findFirst({
    where: { id: personId, deletedAt: null },
    include: {
      affiliations: {
        where: { isCurrent: true },
        include: { organization: { select: { name: true } } },
        take: 1,
      },
      expertise: { include: { expertise: { select: { name: true } } } },
      publications: { orderBy: [{ year: "desc" }], take: 6 },
    },
  });
  if (!p) return new Response("Not found", { status: 404 });

  const current = p.affiliations[0];
  const input: BriefingInput = {
    name: `${p.honorific ? p.honorific + " " : ""}${p.fullName}`,
    headline: [current?.role, current?.organization.name].filter(Boolean).join(" · "),
    region: p.region,
    skills: p.expertise.map((e) => e.expertise.name),
    bio: (p.bio ?? p.resume ?? "").slice(0, 500),
    publications: p.publications.map((x) => x.title),
    publicationCount: p.publicationCount,
    engagementCount: p.engagementCount,
  };

  const locale = await getLocale();
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of streamBriefing(query, input, locale)) {
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (err) {
        console.error("[intelligence] briefing stream failed:", err);
        controller.enqueue(encoder.encode(" (briefing unavailable right now)"));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
