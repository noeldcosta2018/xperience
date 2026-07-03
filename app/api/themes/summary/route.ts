import { getSessionContext } from "@/lib/auth/session";
import { getThemeDashboard } from "@/lib/themes/queries";
import { streamThemeSummary } from "@/lib/themes/summary";
import { getLocale } from "@/lib/i18n/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// Streams the AI thematic summary for one theme (tag).
export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });

  let tagId = "";
  try {
    const body = (await req.json()) as { tagId?: unknown };
    tagId = (body.tagId ?? "").toString();
  } catch {
    return new Response("Invalid body", { status: 400 });
  }

  const d = await getThemeDashboard(tagId);
  if (!d) return new Response("Not found", { status: 404 });

  const locale = await getLocale();
  const input = {
    name: d.name,
    peopleCount: d.peopleCount,
    orgCount: d.orgCount,
    interactions: d.interactions,
    localCount: d.localCount,
    intlCount: d.intlCount,
    topExpertise: d.topExpertise.map((e) => e.name),
    sampleRoles: d.topPeople
      .slice(0, 6)
      .map((p) => `${p.role ?? "specialist"}${p.org ? " at " + p.org : ""}`),
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of streamThemeSummary(input, locale)) {
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (err) {
        console.error("[themes] summary stream failed:", err);
        controller.enqueue(encoder.encode(" "));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
