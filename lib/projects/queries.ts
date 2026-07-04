import { prisma } from "@/lib/db/prisma";

// Projects list for the board.
export async function listProjects() {
  const rows = await prisma.project.findMany({
    where: { deletedAt: null },
    include: {
      qfEntity: { select: { name: true } },
      _count: { select: { members: true, interactions: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    status: p.status,
    entityName: p.qfEntity.name,
    memberCount: p._count.members,
    interactionCount: p._count.interactions,
    startDate: p.startDate,
    endDate: p.endDate,
  }));
}

// A single project with its members and logged interactions.
export async function getProject(id: string) {
  return prisma.project.findFirst({
    where: { id, deletedAt: null },
    include: {
      qfEntity: { select: { id: true, name: true } },
      members: {
        include: { person: { select: { id: true, fullName: true, honorific: true } } },
        orderBy: { createdAt: "asc" },
      },
      interactions: {
        where: { deletedAt: null },
        orderBy: { startDate: "desc" },
        select: { id: true, title: true, type: true, startDate: true, subjectType: true, subjectId: true },
      },
    },
  });
}

// People options for adding a project member (id + name).
export async function listPeopleForPicker() {
  return prisma.person.findMany({
    where: { deletedAt: null, status: "ACTIVE" },
    select: { id: true, fullName: true },
    orderBy: { fullName: "asc" },
  });
}

// A person's project memberships (across every entity: shared data).
export async function getProjectsForPerson(personId: string) {
  const rows = await prisma.projectMember.findMany({
    where: { personId, project: { deletedAt: null } },
    include: { project: { include: { qfEntity: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
  });
  return rows.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    role: m.role,
    status: m.project.status,
    entityName: m.project.qfEntity.name,
  }));
}
