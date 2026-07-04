import { getSessionContext } from "@/lib/auth/session";
import { buildReport, REPORT_TYPES, type ReportType } from "@/lib/reports/csv";

export const runtime = "nodejs";

// Standard report export (P3.6). Streams a CSV download for one report type.
export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  const ctx = await getSessionContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });

  const { type } = await params;
  if (!REPORT_TYPES.includes(type as ReportType)) {
    return new Response("Unknown report", { status: 404 });
  }

  const { filename, csv } = await buildReport(type as ReportType);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
