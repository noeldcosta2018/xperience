import { prisma } from "@/lib/db/prisma";

// Future field-gating switch. OFF in v1 — read stays open (decisions.md #2).
// No read-gating logic consumes this yet; it exists so gating can be turned on
// later from admin without a migration.
export async function getFieldGatingEnabled(): Promise<boolean> {
  const row = await prisma.appConfig.findUnique({ where: { key: "fieldGatingEnabled" } });
  return row?.value === "true";
}
