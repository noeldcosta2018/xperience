import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import pg from "pg";
process.loadEnvFile();
const dir = "prisma/migrations";
const names = readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const client = new pg.Client({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL });
await client.connect();
for (const name of names) {
  const p = join(dir, name, "migration.sql");
  if (!existsSync(p)) continue;
  const raw = readFileSync(p, "utf8");
  const lf = raw.replace(/\r\n/g, "\n");
  if (lf !== raw) writeFileSync(p, lf);
  const checksum = createHash("sha256").update(Buffer.from(lf, "utf8")).digest("hex");
  const r = await client.query('UPDATE "_prisma_migrations" SET checksum = $1 WHERE migration_name = $2', [checksum, name]);
  console.log(name, r.rowCount ? "aligned" : "not-recorded");
}
await client.end();
console.log("done");
