import { getSessionContext } from "@/lib/auth/session";
import { getOperationalAnalytics } from "@/lib/insights/queries";
import { streamExecutiveBriefing } from "@/lib/insights/executive";
import { getLocale } from "@/lib/i18n/server";

export const runtime = "nodejs";
export const maxDuration = 60;

// Streams the leadership executive briefing over the operational analytics.
export async function POST() {
  const ctx = await getSessionContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });

  const [analytics, locale] = await Promise.all([getOperationalAnalytics(), getLocale()]);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of streamExecutiveBriefing(analytics, locale)) {
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (err) {
        console.error("[insights] executive briefing stream failed:", err);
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
