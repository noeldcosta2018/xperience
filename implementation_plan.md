# Implementation Plan — Phase 1: Foundation (model + auth + tenant)

**Goal:** The full domain schema migrated into Supabase, Auth.js email/password login that puts `userId`/`qfEntityId`/`roleId` in the session, subdomain→entity resolution with a dev override, and an AuditLog write helper every future mutation calls. Seeded with real starter data.

**Mode:** Antigravity C. Halt for approval before execution.

**Depends on decisions:** `loop/decisions.md` (statuses = lookup table, field gating OFF, positions shared, expertise taxonomy, Credentials auth behind an abstraction, Prisma+Auth.js on Supabase). These override `docs/`.

---

## 1. Prisma schema — all domain models

One migration creates everything. Models (+ keep existing `AppConfig`):

**Directory (shared, NOT tenant-scoped):**
- `Person` — + `gender Gender?`, `expertise PersonExpertise[]`, sensitive-field markers kept (gating off in v1). Soft-delete via `deletedAt`.
- `Organization` — + `metadata Json?`. Soft-delete.
- `Affiliation` — time-boxed; `endDate` null = current; `isCurrent` stored; never deleted (no `deletedAt`, we keep rows; closing = set endDate).
- `Interaction` — polymorphic (`subjectType`/`subjectId`), `qfEntityId`, soft-delete.
- `Expertise` (taxonomy) + `PersonExpertise` (join).
- `Tag`, `TagCategory`, `TagAssignment` (polymorphic).

**Succession:**
- `Position` (owned by `qfEntityId`, shared visibility), `PositionMapping` (`statusId` → lookup), `MappingStatus` (lookup: `name`, `order`, `isTerminal`, `isActive`).

**Access + tenant:**
- `QFEntity`, `User` (+ **`passwordHash String?`** — see note), `Role` (`permissions Json`), `AccessGrant`.

**Import + audit:**
- `ImportBatch`, `ImportRow`, `AuditLog`.

**Enums:** `LocationType, OrgType, RecordStatus, Gender, InteractionSubjectType, InteractionType, TagSubjectType, PositionType, PositionStatus, UserStatus, QFEntityStatus, AccessSubjectType, AccessResourceType, AccessLevel, ImportBatchStatus, ImportResolution, AuditAction`.

**Indexes:** FKs, `Affiliation(personId/organizationId/isCurrent)`, `Interaction(subjectType,subjectId)`, `TagAssignment(subjectType,subjectId)`, `AccessGrant(resourceType,resourceId)`, `User.email @unique`, `QFEntity.slug @unique`. (Full-text/pg_trgm deferred to Phase 3.)

> **Schema addition to flag:** `User.passwordHash` is not in `data-model.md`, but `decisions.md` mandates email/password via Auth.js Credentials, which needs a stored hash. Nullable so future SSO users need no password. Hashing: **bcryptjs** (pure-JS, no native build on Windows).

## 2. Prisma runtime + migration (Prisma 7)
- `[NEW] lib/db/prisma.ts` — singleton `PrismaClient` using the **driver adapter** `@prisma/adapter-pg` + `pg`, connection = pooled `DATABASE_URL`. (Prisma 7 requires an adapter for runtime.)
- `prisma.config.ts` already points Migrate at `DIRECT_URL`.
- Run `prisma migrate dev --name init` → **writes tables to the live Supabase dev DB** (see Q1). Migration checked in under `prisma/migrations/`.
- **Installs:** `@prisma/adapter-pg`, `pg`, `@types/pg`, `bcryptjs`, `@types/bcryptjs`, `next-auth@beta` (Auth.js v5, App-Router/React-19 compatible).

## 3. Auth.js (v5) — email/password behind an abstraction
- `[NEW] lib/auth/config.ts` — Auth.js config, **Credentials provider** with an `authorize()` that: looks up `User` by email, verifies bcrypt hash, checks `status=ACTIVE`, returns `{id, email, name, qfEntityId, roleId}`. JWT session strategy.
- `[NEW] lib/auth/index.ts` — exports `auth`, `signIn`, `signOut`, `handlers`. Provider list is a thin array so **Entra ID SSO** slots in later without reworking sessions/callbacks.
- `jwt`/`session` callbacks copy `userId`, `qfEntityId`, `roleId` onto the token/session. `[NEW] types/next-auth.d.ts` augments Session/JWT types.
- `[NEW] app/api/auth/[...nextauth]/route.ts` — mounts handlers.
- `[NEW] app/(auth)/login/page.tsx` — minimal branded login form (entity from tenant context). Server action → `signIn`.

## 4. Subdomain → entity resolution (with dev override)
- `[NEW] middleware.ts` — read host subdomain slug; set `x-qf-entity-slug`. **Dev override:** if `NEXT_PUBLIC_DEV_ENTITY_SLUG` env or `?entity=` present (dev only), use it — so localhost works without real subdomains.
- `[NEW] lib/auth/tenant.ts` — `resolveEntityBySlug(slug)` → cached `QFEntity` lookup; helper to read current entity in server components.

## 5. AuditLog write helper
- `[NEW] lib/audit.ts` — `writeAudit({ userId, qfEntityId, action, resourceType, resourceId, before?, after? })` → `prisma.auditLog.create`. Every mutation from Phase 2 on calls this. Add a thin `withAudit()` wrapper pattern for mutations.

## 6. Seed (`prisma/seed.ts`, replace the empty stub)
- QFEntities: **WISE** (`wise`), **QF R&D** (`rnd`).
- 5 Roles with baseline `permissions` JSON: `SUPER_ADMIN, ENTITY_ADMIN, EDITOR, CONTRIBUTOR, VIEWER`.
- Test users (bcrypt-hashed password, e.g. `Passw0rd!`): one SUPER_ADMIN, one ENTITY_ADMIN@WISE, one EDITOR@rnd, one VIEWER.
- Default `MappingStatus` set (Shortlisted, Nominated, Under Review, Confirmed; Declined + Not Selected as terminal exits) with `order`.
- TagCategories: Strategic Initiative, Theme, Demographic. A few Expertise rows.
- Idempotent (`upsert`), re-runnable.

## 7. Tests — the Phase-1 gate
Verify criteria: *login sets right entity+role in session; middleware resolves a slug to an entity; a sample mutation writes an AuditLog row.* Proposed split (see Q2):
- **Vitest unit (in `npm run verify`, no live DB — Prisma mocked):**
  - `authorize()` returns the user with correct `qfEntityId`/`roleId` for valid creds; rejects bad password / suspended user.
  - `jwt`/`session` callbacks attach `userId`/`qfEntityId`/`roleId`.
  - middleware slug parsing + dev override.
  - `writeAudit()` calls `auditLog.create` with the exact expected payload (mocked Prisma).
  - bcrypt hash/verify round-trip.
- **Playwright e2e (`test:e2e`, against seeded dev DB):** log in as the WISE ENTITY_ADMIN via the login form → session reflects WISE + role; one seeded mutation writes a visible AuditLog row.

## Files summary
`[MODIFY]` prisma/schema.prisma, prisma/seed.ts, package.json (deps), .env(.example) (add `NEXT_PUBLIC_DEV_ENTITY_SLUG`).
`[NEW]` prisma/migrations/**, lib/db/prisma.ts, lib/auth/{config,index,tenant}.ts, types/next-auth.d.ts, middleware.ts, lib/audit.ts, app/api/auth/[...nextauth]/route.ts, app/(auth)/login/page.tsx, tests/*.test.ts, e2e/login.spec.ts.

## Execution order → `task.md`
1. Install deps → 2. Write schema → 3. `lib/db/prisma.ts` adapter → 4. `migrate dev --name init` (live Supabase) → 5. Auth config + route + types → 6. middleware + tenant → 7. audit helper → 8. login page → 9. seed + run seed → 10. tests (unit + e2e) → 11. **GATE** `npm run verify` + `npm run test:e2e` green → 12. reviewer subagent → 13. progress/tasks bookkeeping → `PHASE-COMPLETE: Phase 1`.

---

## Questions to confirm before I build

**Q1 — Migrate against the live Supabase DB now?** Phase 1's first migration writes ~19 tables into your Supabase project (`gbqchkxkxrjvjgteckbk`). It's a dev DB and this is expected, but it's a real write to your cloud DB. OK to proceed? (Alternative: I stand up a local Postgres via Docker for dev/tests and keep Supabase for later — more moving parts.)

**Q2 — Test strategy for DB-touching code.** Recommend: Prisma **mocked** in Vitest units (fast, deterministic, in `verify`) + one **Playwright e2e** login against the seeded Supabase dev DB. Alternative: full integration tests against a real test database (needs a separate test DB/schema so `verify` stays isolated and repeatable).

**Note (no action needed):** I'm adding `User.passwordHash` (nullable) — required by the Credentials decision, absent from `data-model.md`. Flag if you'd rather store credentials elsewhere.
