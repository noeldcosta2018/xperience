import { prisma } from "@/lib/db/prisma";
import type { TaskStatus, TaskPriority } from "@prisma/client";

export type TaskCard = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  entityName: string;
  assigneeName: string | null;
  creatorName: string | null;
  subjectLabel: string | null;
  subjectHref: string | null;
};

// All tasks (data is shared; cross-entity visibility is the R2/R3 intent), with
// assignee / creator / subject names resolved for display.
export async function listTasks(opts: { mine?: boolean; userId?: string } = {}): Promise<TaskCard[]> {
  const tasks = await prisma.task.findMany({
    where: opts.mine && opts.userId ? { assigneeId: opts.userId } : {},
    include: { qfEntity: { select: { name: true } } },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    take: 300,
  });
  if (!tasks.length) return [];

  const userIds = [
    ...new Set(tasks.flatMap((t) => [t.assigneeId, t.createdById].filter(Boolean) as string[])),
  ];
  const persIds = tasks.filter((t) => t.subjectType === "PERSON" && t.subjectId).map((t) => t.subjectId!);
  const posIds = tasks.filter((t) => t.subjectType === "POSITION" && t.subjectId).map((t) => t.subjectId!);
  const orgIds = tasks.filter((t) => t.subjectType === "ORGANIZATION" && t.subjectId).map((t) => t.subjectId!);

  const [users, persons, positions, orgs] = await Promise.all([
    userIds.length
      ? prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, name: true } })
      : [],
    persIds.length
      ? prisma.person.findMany({ where: { id: { in: persIds } }, select: { id: true, fullName: true } })
      : [],
    posIds.length
      ? prisma.position.findMany({ where: { id: { in: posIds } }, select: { id: true, title: true } })
      : [],
    orgIds.length
      ? prisma.organization.findMany({ where: { id: { in: orgIds } }, select: { id: true, name: true } })
      : [],
  ]);
  const uName = new Map(users.map((u) => [u.id, u.name]));
  const pName = new Map(persons.map((p) => [p.id, p.fullName]));
  const posName = new Map(positions.map((p) => [p.id, p.title]));
  const oName = new Map(orgs.map((o) => [o.id, o.name]));

  function subject(type: string | null, id: string | null): { label: string | null; href: string | null } {
    if (!type || !id) return { label: null, href: null };
    if (type === "PERSON") return { label: pName.get(id) ?? null, href: `/people/${id}` };
    if (type === "POSITION") return { label: posName.get(id) ?? null, href: `/positions/${id}` };
    return { label: oName.get(id) ?? null, href: `/organizations/${id}` };
  }

  return tasks.map((t) => {
    const s = subject(t.subjectType, t.subjectId);
    return {
      id: t.id,
      title: t.title,
      description: t.description,
      status: t.status,
      priority: t.priority,
      dueDate: t.dueDate,
      entityName: t.qfEntity.name,
      assigneeName: t.assigneeId ? (uName.get(t.assigneeId) ?? null) : null,
      creatorName: uName.get(t.createdById) ?? null,
      subjectLabel: s.label,
      subjectHref: s.href,
    };
  });
}

export async function listAssignableUsers() {
  return prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}

export type SubjectTask = {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  entityName: string;
  assigneeName: string | null;
};

// Tasks that reference a given subject, across every entity (P2.4 cross-entity
// visibility). Used to surface related work on a person or org profile.
export async function getTasksForSubject(
  subjectType: "PERSON" | "ORGANIZATION" | "POSITION",
  subjectId: string,
): Promise<SubjectTask[]> {
  const tasks = await prisma.task.findMany({
    where: { subjectType, subjectId },
    include: { qfEntity: { select: { name: true } } },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }],
  });
  const assigneeIds = [...new Set(tasks.map((t) => t.assigneeId).filter(Boolean) as string[])];
  const users = assigneeIds.length
    ? await prisma.user.findMany({ where: { id: { in: assigneeIds } }, select: { id: true, name: true } })
    : [];
  const uName = new Map(users.map((u) => [u.id, u.name]));
  return tasks.map((t) => ({
    id: t.id,
    title: t.title,
    status: t.status,
    priority: t.priority,
    dueDate: t.dueDate,
    entityName: t.qfEntity.name,
    assigneeName: t.assigneeId ? (uName.get(t.assigneeId) ?? null) : null,
  }));
}
