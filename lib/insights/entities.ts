import { prisma } from "@/lib/db/prisma";

export type EntityDashboardRow = {
  id: string;
  name: string;
  users: number;
  interactions: number;
  opportunities: number;
  positions: number;
  tasks: number;
  focalUserName: string | null;
  slaDays: number | null;
};

// Per-entity activity dashboard (R4). Each QF entity's footprint on the shared
// directory: its engagements, opportunities, registered positions, tasks and
// team. Shared data, but this reads the picture one entity at a time.
export async function getEntityDashboards(): Promise<EntityDashboardRow[]> {
  const [entities, users] = await Promise.all([
    prisma.qFEntity.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { users: true, interactions: true, opportunities: true, positions: true, tasks: true },
        },
      },
    }),
    prisma.user.findMany({ select: { id: true, name: true } }),
  ]);

  const userName = new Map(users.map((u) => [u.id, u.name]));
  return entities.map((e) => ({
    id: e.id,
    name: e.name,
    users: e._count.users,
    interactions: e._count.interactions,
    opportunities: e._count.opportunities,
    positions: e._count.positions,
    tasks: e._count.tasks,
    focalUserName: e.focalUserId ? (userName.get(e.focalUserId) ?? null) : null,
    slaDays: e.dataQualitySlaDays,
  }));
}
