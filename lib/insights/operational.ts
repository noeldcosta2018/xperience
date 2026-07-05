import { prisma } from "@/lib/db/prisma";

export type KeyedCount = { key: string; count: number };

const TASK_STATUS = ["TODO", "IN_PROGRESS", "IN_REVIEW", "BLOCKED", "DONE"];
const TASK_PRIORITY = ["HIGH", "MEDIUM", "LOW"];
const OPP_TYPE = ["GIG", "PROJECT", "MENTORING", "ADVISORY"];
const MATCH_STAGE = ["SUGGESTED", "SHORTLISTED", "CONTACTED", "PLACED", "DECLINED"];
const PROJECT_STATUS = ["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED"];

// Order grouped rows by a known key sequence, filling gaps with zero.
function ordered(rows: { k: string; c: number }[], keys: string[]): KeyedCount[] {
  const m = new Map(rows.map((r) => [r.k, r.c]));
  return keys.map((key) => ({ key, count: m.get(key) ?? 0 }));
}

export type OperationalBreakdowns = {
  tasks: { total: number; byStatus: KeyedCount[]; byPriority: KeyedCount[] };
  marketplace: {
    total: number;
    open: number;
    candidates: number;
    byType: KeyedCount[];
    byStage: KeyedCount[];
  };
  projects: { total: number; active: number; byStatus: KeyedCount[] };
};

// Operational analytics for the work areas that sit on the directory: task
// workflow, the talent marketplace, and projects. Complements the people/
// engagement analytics on the Insights page.
export async function getOperationalBreakdowns(): Promise<OperationalBreakdowns> {
  const [taskStatus, taskPriority, opps, matchStages, projects] = await Promise.all([
    prisma.task.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.task.groupBy({ by: ["priority"], _count: { _all: true } }),
    prisma.opportunity.findMany({ where: { deletedAt: null }, select: { status: true, type: true } }),
    prisma.opportunityMatch.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.project.findMany({ where: { deletedAt: null }, select: { status: true } }),
  ]);

  const tasksByStatus = ordered(
    taskStatus.map((r) => ({ k: r.status, c: r._count._all })),
    TASK_STATUS,
  );
  const tasksByPriority = ordered(
    taskPriority.map((r) => ({ k: r.priority, c: r._count._all })),
    TASK_PRIORITY,
  );
  const taskTotal = tasksByStatus.reduce((s, r) => s + r.count, 0);

  const oppTypeCounts = new Map<string, number>();
  let open = 0;
  for (const o of opps) {
    oppTypeCounts.set(o.type, (oppTypeCounts.get(o.type) ?? 0) + 1);
    if (o.status === "OPEN") open += 1;
  }
  const byType = ordered(
    [...oppTypeCounts.entries()].map(([k, c]) => ({ k, c })),
    OPP_TYPE,
  );
  const byStage = ordered(
    matchStages.map((r) => ({ k: r.status, c: r._count._all })),
    MATCH_STAGE,
  );
  const candidates = byStage.reduce((s, r) => s + r.count, 0);

  const projStatusCounts = new Map<string, number>();
  for (const p of projects) projStatusCounts.set(p.status, (projStatusCounts.get(p.status) ?? 0) + 1);
  const projByStatus = ordered(
    [...projStatusCounts.entries()].map(([k, c]) => ({ k, c })),
    PROJECT_STATUS,
  );

  return {
    tasks: { total: taskTotal, byStatus: tasksByStatus, byPriority: tasksByPriority },
    marketplace: { total: opps.length, open, candidates, byType, byStage },
    projects: {
      total: projects.length,
      active: projStatusCounts.get("ACTIVE") ?? 0,
      byStatus: projByStatus,
    },
  };
}
