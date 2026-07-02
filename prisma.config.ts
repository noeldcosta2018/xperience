import path from "node:path";
import { defineConfig, env } from "prisma/config";

// Prisma 7 no longer auto-loads .env. Node 20.12+/24 provides loadEnvFile.
// Guarded: absent .env (e.g. CI running `prisma generate`) must not crash.
try {
  process.loadEnvFile();
} catch {
  // no .env present — fine for commands that don't need a connection URL
}

// Prisma 7 configuration. Connection URLs live here (not in schema.prisma).
// - datasource.url: the DIRECT (non-pooled, port 5432) connection, used by
//   Prisma Migrate and introspection. The pooled URL (DATABASE_URL) is used
//   at runtime by PrismaClient via a driver adapter, wired in Phase 1.
export default defineConfig({
  schema: path.join("prisma", "schema.prisma"),
  migrations: {
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DIRECT_URL"),
  },
});
