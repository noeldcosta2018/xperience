import { cache } from "react";
import { prisma } from "@/lib/db/prisma";

// Resolve a QF entity by its subdomain slug. Request-cached so repeated lookups
// in one render don't re-query. Server-only (imports Prisma).
export const getEntityBySlug = cache(async (slug: string) => {
  return prisma.qFEntity.findUnique({ where: { slug } });
});
