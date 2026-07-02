# Progress log

Append one short entry per iteration: what you did, what you learned, anything to watch next time.

---

## 2026-07-02 — Phase 0: Repo & loop baseline ✅

**Did:** Scaffolded Next.js 16 (App Router, TS) + Tailwind v4 + shadcn/ui (radix base, RTL enabled for Arabic) via a temp dir merged to root (kept our CLAUDE.md/README/docs/loop). Installed Prisma 7, Vitest 4, Playwright (chromium). Wrote `prisma/schema.prisma` (datasource + generator + placeholder `AppConfig` model, no domain models yet), runnable `prisma/seed.ts`, `vitest.config.ts` + `tests/smoke.test.ts`, `playwright.config.ts` + `e2e/home.spec.ts`. Added `verify` script. `.env` filled with real Supabase creds (git-ignored). `git init` done, no commit.

**Verify:** `npm run verify` green (typecheck + lint + 2 unit tests + build). `npm run test:e2e` green (1 Playwright test). `prisma generate` green.

**Learned / watch next time:**
- **Prisma 7 breaking changes.** `url`/`directUrl` are gone from `schema.prisma`. Connection lives in `prisma.config.ts` under `datasource.url` (there is no `directUrl` key — use the DIRECT/5432 URL there for Migrate; the pooled URL is for runtime). Prisma 7 no longer auto-loads `.env`; `prisma.config.ts` calls `process.loadEnvFile()` (Node 24), guarded for CI. Runtime `PrismaClient` will need a **driver adapter** (`@prisma/adapter-pg` + `pg`) — deferred to Phase 1 when we actually connect and migrate.
- **Dropped `@vitejs/plugin-react`** — its v6 pulls a Babel 8 peer that conflicts with the Next/Babel 7 tree. Not needed for non-JSX unit tests. When Phase 2 needs React component tests, add a pinned-compatible setup then.
- `create-next-app` refuses a non-empty dir → scaffolded into `scaffold-tmp/` and merged up.
- No migration yet (Phase 1). No models beyond `AppConfig` placeholder yet.
