import { prisma } from "@/lib/db/prisma";
import { toCsv } from "@/lib/reports/format";

export { toCsv };

function ymd(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

export const REPORT_TYPES = ["people", "engagements", "succession", "projects"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

// Build one of the standard reports as a CSV string.
export async function buildReport(type: ReportType): Promise<{ filename: string; csv: string }> {
  switch (type) {
    case "people": {
      const people = await prisma.person.findMany({
        where: { deletedAt: null, status: "ACTIVE" },
        select: {
          fullName: true,
          locationType: true,
          country: true,
          region: true,
          primaryEmail: true,
          phone: true,
          validationStatus: true,
          openToEngage: true,
          engagementCount: true,
          publicationCount: true,
          expertise: { include: { expertise: { select: { name: true } } } },
        },
        orderBy: { fullName: "asc" },
      });
      const headers = [
        "Name",
        "Location",
        "Country",
        "Region",
        "Email",
        "Phone",
        "Validation",
        "Open to engage",
        "Engagements",
        "Publications",
        "Expertise",
      ];
      const rows = people.map((p) => [
        p.fullName,
        p.locationType,
        p.country,
        p.region,
        p.primaryEmail,
        p.phone,
        p.validationStatus,
        p.openToEngage ? "Yes" : "No",
        p.engagementCount,
        p.publicationCount,
        p.expertise.map((e) => e.expertise.name).join("; "),
      ]);
      return { filename: "directory-people.csv", csv: toCsv(headers, rows) };
    }
    case "engagements": {
      const rows0 = await prisma.interaction.findMany({
        where: { deletedAt: null },
        include: { qfEntity: { select: { name: true } } },
        orderBy: { startDate: "desc" },
      });
      const headers = ["Title", "Type", "Entity", "Subject type", "Start", "End"];
      const rows = rows0.map((i) => [
        i.title,
        i.type,
        i.qfEntity.name,
        i.subjectType,
        ymd(i.startDate),
        ymd(i.endDate),
      ]);
      return { filename: "qf-engagements.csv", csv: toCsv(headers, rows) };
    }
    case "succession": {
      const positions = await prisma.position.findMany({
        include: {
          qfEntity: { select: { name: true } },
          mappings: {
            include: { person: { select: { fullName: true } }, status: { select: { name: true } } },
          },
        },
        orderBy: { title: "asc" },
      });
      const headers = ["Position", "Type", "Entity", "Position status", "Candidate", "Stage", "Appointed"];
      const rows: (string | number | null)[][] = [];
      for (const p of positions) {
        if (p.mappings.length === 0) {
          rows.push([p.title, p.type, p.qfEntity.name, p.status, "", "", ""]);
        }
        for (const m of p.mappings) {
          rows.push([
            p.title,
            p.type,
            p.qfEntity.name,
            p.status,
            m.person.fullName,
            m.status.name,
            m.appointedAt ? "Yes" : "No",
          ]);
        }
      }
      return { filename: "succession-pipeline.csv", csv: toCsv(headers, rows) };
    }
    case "projects": {
      const projects = await prisma.project.findMany({
        where: { deletedAt: null },
        include: {
          qfEntity: { select: { name: true } },
          _count: { select: { members: true, interactions: true } },
        },
        orderBy: { name: "asc" },
      });
      const headers = ["Project", "Status", "Entity", "Members", "Interactions", "Start", "End"];
      const rows = projects.map((p) => [
        p.name,
        p.status,
        p.qfEntity.name,
        p._count.members,
        p._count.interactions,
        ymd(p.startDate),
        ymd(p.endDate),
      ]);
      return { filename: "projects.csv", csv: toCsv(headers, rows) };
    }
  }
}
