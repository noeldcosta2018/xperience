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

## 2026-07-02 — Phase 1: Foundation (model + auth + tenant) ✅

**Did:** Full Prisma schema — 19 domain models + `AppConfig`, all enums, indexes. Soft-delete on Person/Org/Interaction; Affiliation kept forever (close via endDate + isCurrent). Sensitive fields marked `/// @sensitive` (gating still OFF). `MappingStatus` lookup with `PositionMapping.statusId` FK. Ran `prisma migrate dev --name init` against Supabase (migration checked in) and seeded (2 entities, 5 roles, 4 users, 6 statuses, 3 tag categories, 5 expertise). Auth.js v5 Credentials (bcryptjs) behind an extensible provider array; session carries userId/qfEntityId/roleId via jwt+session callbacks. `proxy.ts` resolves subdomain→entity with a localhost dev override; pure slug logic kept out of the edge bundle; DB lookup isolated in `lib/tenant/entity.ts`. `writeAudit` helper; login writes an audit row. Login + home pages. 20 Vitest units (mocked Prisma) + 3 Playwright e2e.

**Verify:** `npm run verify` green (typecheck + lint + 20 tests + build); `npm run test:e2e` green (3). Reviewer subagent PASS, no blockers.

**Learned / watch next time:**
- **`prisma migrate dev` did NOT regenerate the client** — the seed failed with "Cannot read properties of undefined (reading 'upsert')" until an explicit `prisma generate`. Run `prisma generate` after migrate if the client looks stale.
- **Next 16 renamed `middleware.ts` → `proxy.ts`** (function `proxy`). Old name builds with a deprecation warning; new name is clean.
- **Prisma 7 runtime needs a driver adapter** (`@prisma/adapter-pg` + `pg`), pooled `DATABASE_URL`; migrations use `DIRECT_URL` via `prisma.config.ts`.
- Auth.js v5 reads `AUTH_SECRET` (kept `NEXTAUTH_SECRET` too); `trustHost: true` for localhost.
- `vi.mock` factory can't reference later `const` — use `vi.hoisted`. Vitest needs the `@/` alias in `vitest.config.ts`.
- Prisma JSON columns need `Prisma.InputJsonValue` typing (not `Record<string, unknown>`).

**Advisories carried forward (reviewer, low severity):**
- Actor references (createdById, recordedById, mappedById, grantedById, uploadedById, assignedById, AuditLog.userId) are unenforced scalar `String`s by design (documented in schema header) — tighten to FKs in Phase 8 hardening.
- e2e audit assertion is cumulative (`> 0`), not a before/after delta — fine for now.
- Design addition: `User.passwordHash` (nullable) — required by the Credentials decision, absent from data-model.md.
