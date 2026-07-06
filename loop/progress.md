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

## 2026-07-02 — Phase 2: Profiles ✅

**Did:** Brand theme (Oryx burgundy palette + Plus Jakarta Sans + burgundy TopNav) applied. Authed app shell at `app/(app)/`. Person + Organization profiles, create/edit/soft-delete, affiliation add/close (never delete), interaction add/soft-delete — all via server actions in `lib/directory/actions.ts` that role-check (`lib/access/can.ts`) then `writeAudit`. Person profile renders the **two separate timelines** (affiliation-history / interaction-history) — wired through `buildPersonTimelines` so the unit test guards the real path. Org profile lists everyone ever affiliated (past + present). Reusable `VoiceInput` (mic) behind `lib/voice/engine.ts` (Web Speech dev; Azure prod later), wired into bio/notes/org-description/org-notes/interaction-description. Minimal `/people` + `/organizations` lists. Seed adds a few sample tags. 8 new Vitest units (28 total) + `e2e/profiles.spec.ts`.

**Verify:** `npm run verify` green (typecheck + lint + 28 tests + build, 12 routes); `npm run test:e2e` green (4). Reviewer PASS, no blockers.

**Decisions honored:** tag *assignment* deferred to Phase 4 (Phase 2 displays tags, assigns expertise); search → Phase 3; modals → Phase 8; field gating OFF; interim write-gating (EDITOR+ edit, CONTRIBUTOR+ interactions, VIEWER read-only) until the Phase 5 grant model.

**Learned / watch next time:**
- **base-ui Button has no `asChild`** (unlike Radix shadcn). Style `Link` with `buttonVariants({ variant })` instead. Its `render` prop is the polymorphism escape hatch.
- shadcn base-nova `Select` doesn't submit a native form value — used native `<select name>` for FormData-based server actions.
- Server actions bound with `.bind(null, id)` in server components, passed to client form components as the `action` prop.
- VoiceInput dictates into a field by `id` (`document.getElementById` + dispatch `input`) so it works with uncontrolled forms.

**Advisories carried forward (reviewer, low/none-blocking):**
- `updatePerson` expertise reconcile is delete-all-then-recreate (not in a `$transaction`) — fine at v1 scale; consider wrapping later.
- `restore*` actions revalidate without redirect (intentional).

## 2026-07-02 — Phase 3: Search ✅

**Did:** Real Postgres FTS — `pg_trgm` extension + GENERATED `tsvector` columns (GIN-indexed) on Person/Organization, `gin_trgm_ops` indexes for fuzzy names. Migration hand-authored (Prisma can't express GENERATED); schema keeps `searchVector Unsupported("tsvector")`; `migrate status` clean. `lib/search/query.ts` runs parameterized `Prisma.sql` (websearch_to_tsquery + trgm `%`, composable `EXISTS` filters for expertise/tags/current-affiliation/QF-involvement), hydrated via Prisma + reordered by rank; org query skipped when people-only filters active. Pure `lib/search/params.ts`. `/directory` combined search (All/People/Orgs scope, all filters) + VoiceInput voice search. Wired into TopNav + home. 5 new unit tests (33 total) + `e2e/search.spec.ts`.

**Verify:** `npm run verify` green (typecheck + lint + 33 tests + build); `npm run test:e2e` green (5). Reviewer PASS — SQL-injection safety confirmed clean (all user input parameter-bound via Prisma.sql/Prisma.join).

**Learned / watch next time:**
- **GENERATED tsvector + Prisma:** create the migration with `--create-only`, hand-edit `ADD COLUMN ... tsvector` → `... GENERATED ALWAYS AS (to_tsvector('simple', coalesce(...))) STORED`, add `CREATE EXTENSION pg_trgm` at top. Keep column as `Unsupported("tsvector")?` in schema so no drift. `migrate dev` still didn't regenerate the client — run `prisma generate` after.
- **trgm index opclass in schema:** `@@index([fullName(ops: raw("gin_trgm_ops"))], type: Gin, map: "...")` — no `postgresqlExtensions` preview flag needed; the extension is created in the migration SQL.
- **Query tsvector via `$queryRaw`** with `Prisma.sql`/`Prisma.join` — the Prisma query builder can't filter `Unsupported` columns. Bind ILIKE wildcards into the *parameter* (`${"%"+region+"%"}`), enum casts as `${val}::"EnumName"`.
- **E2E flakiness:** parallel specs against one `next dev` server timed out during cold route compilation. Set `fullyParallel:false, workers:1` in playwright.config → reliably green. (reuseExistingServer can leave a stale server; re-run if a cold run flakes.)

## 2026-07-02 — Phase 4: Tags & strategic mapping ✅

**Did:** First admin surface — `/admin/tags` CRUD for tag categories + tags (SUPER_ADMIN + ENTITY_ADMIN), archive-over-delete via new `archived` flags (migration). `TagManager` assigns/removes tags on person & org profiles (CONTRIBUTOR+). Directory gained a by-category filter (parameterized EXISTS join) alongside per-tag. Interaction→initiative-tag link (checkboxes → `relatedTagIds`). Admin link in TopNav for admins. `listActiveTagsGrouped` (pickers/filters, excludes archived) vs `listAdminTagCategories` (admin, includes archived). 36 unit tests + `e2e/tags.spec.ts`.

**Verify:** `npm run verify` green (36 tests + build); `npm run test:e2e` green (6). Reviewer PASS — injection-safe, capability checks + audit on every mutation.

**Learned / watch next time:**
- **Generated-column drift bit us:** `prisma migrate dev` for the archived flags auto-emitted `ALTER COLUMN "searchVector" DROP DEFAULT` (fails: generated column). Fix each time: `--create-only`, delete the spurious searchVector ALTER lines, keep only the intended changes, then `migrate resolve --rolled-back <name>` (if it half-applied) + `migrate deploy`. Documented inline in the migration.
- **Playwright `getByRole(name)` is substring/normalized by default** → "Climate" matched "Climate Policy". Use `{ exact: true }`.
- **Server-action form assertions:** asserting on text that also exists in a `<select>` option passes prematurely. Wait on the actual result element (the rendered badge), not text that pre-exists in the form.
- Passing bound server actions (`fn.bind(null, id, bool)`) from server components to client components works for archive/restore toggles.

**Non-blocking (reviewer):** archive-toggle audit rows carry `after:{archived}` but no `before` (trivially inferable) — fine.

## 2026-07-02 — Phase 5: Access control ✅ (load-bearing)

**Did:** Replaced interim role-only checks with the real segmented model. `lib/access/policy.ts` (pure): `resolveResourceLevel` (super→FULL, owner-entity→FULL, entity/user grants, read-open VIEW floor, highest wins) + `canEditProfile`/`canContribute`/`canManageGrants` (role × level). `lib/access/guard.ts` loads owner+grants from DB and asserts before every mutation. `ownerEntityId` on Person/Org (migration + backfill from createdById), set server-side on create. Per-profile `AccessManager` (entity → VIEW/EDIT/FULL) gated to admins with FULL; `createGrant` (audit GRANT) / `revokeGrant` (audit DELETE). `fieldGatingEnabled` AppConfig flag (default off) + `/admin/settings` toggle (SUPER_ADMIN) — **nothing consumes it** (read stays open). Profile pages gate all controls via the same policy; read (name/contact/timelines) ungated. 47 unit tests (incl. `policy.test.ts` role×level×ownership matrix) + `e2e/access.spec.ts`.

**Model (user-confirmed):** editing/affiliations/soft-delete require the user's ENTITY to own the profile OR hold EDIT/FULL grant; contributing (interactions/tags) also requires EDIT-level; grants need FULL + admin role; SUPER_ADMIN FULL everywhere; read open to all.

**Verify:** `npm run verify` green (47 tests + build); `npm run test:e2e` green (7 — existing super-admin tests unaffected). Reviewer PASS, adversarial — **no authorization bypass**; every mutation asserts on the real resource, no client-trusted owner/level.

**Learned / watch next time:**
- **Editing an already-applied migration file breaks its checksum** → `migrate dev` demands a reset. Non-destructive fix: `sha256sum` the file, `UPDATE "_prisma_migrations" SET checksum=... WHERE migration_name=...` via `npx prisma db execute --stdin` (Prisma 7: no `--schema` flag). Better: apply new migrations with `migrate deploy` (records current-file checksum) rather than re-`migrate dev` after a hand-edit.
- Generated-column drift recurs on EVERY migration touching Person/Org: `--create-only`, strip the `ALTER COLUMN "searchVector" DROP DEFAULT` lines, `migrate deploy`.
- Prisma enums (InteractionSubjectType, TagSubjectType, AccessResourceType) are string-literal unions, so `PERSON`/`ORGANIZATION` values are cross-assignable — no cast needed passing subjectType to the access guard.

**Non-blocking (reviewer):** implementation_plan doc drift (getFieldGatingEnabled is in config.ts not settings.ts) — cosmetic.

## 2026-07-02 — Phase 6: Succession + AI matching ✅ (two increments)

**6a — Succession core:** Positions register/edit (`canRegisterPositions` = SUPER_ADMIN/ENTITY_ADMIN; `assertCanManagePosition` restricts ENTITY_ADMIN to its own entity's positions — SUPER_ADMIN any). Shared visibility. Map candidates from directory (dedupe, default = first non-terminal MappingStatus), status board grouped by status + muted terminal area, change status (audit STATUS_CHANGE) / remove. `lib/succession/{guard,queries,actions,status}.ts`, `/positions` pages. e2e/succession.spec.

**6b — AI matching (KEYLESS, delegated decision):** `lib/matching/engine.ts` — `MatchEngine` interface + deterministic `HeuristicMatchEngine` (keyword-overlap score + rationale). `lib/matching/signal.ts` (pure) assembles candidate signals and **excludes protected attributes** (gender never selected; Demographic tags stripped) — unit-tested with a real fairness proof (a 'youth' criteria token that would match a leaked Demographic tag does not change the score). `suggestCandidates` audits every run; `confirmSuggestion` is human-in-the-loop (routes through mapCandidate → re-checks permission). Production **pgvector + Claude re-rank** documented as a slot-in behind the interface, NOT activated (no keys; data residency unconfirmed per docs). SuggestionsPanel on the board (useTransition → server action → rationale list → confirm).

**Verify:** `npm run verify` green (60 unit tests + build); `npm run test:e2e` green (9). Reviewer PASS (adversarial on position auth + fairness). Addressed both reviewer findings: added `tests/signal.test.ts` (real fairness) + `tests/succession-guard.test.ts` (cross-entity ENTITY_ADMIN denied, mocked prisma).

**Learned / watch next time:**
- **JSX arrow-body conversion:** changing `.map(x => (…))` to `.map(x => { const y=…; return (…) })` means the closing `))` becomes `);})}` — easy to miss, tsc/build catches it.
- **`notFound()` narrowing doesn't reach a nested closure's TYPE references** (`typeof position.mappings` inside a helper fn declared after the guard) → "possibly null". Inline the logic or capture a non-null const.
- **Prisma `notIn: []`** — guard against empty arrays (`...(ids.length ? { id: { notIn: ids } } : {})`).
- Extracting DB-bound logic (protected-attr exclusion) into a **pure helper** made the fairness guarantee unit-testable — do this for anything security/fairness-relevant.
- Calling a server action (`mapCandidate`) from another server action (`confirmSuggestion`) works and re-runs its own auth checks.

**Deferred to production:** real pgvector embeddings + Claude re-rank (behind MatchEngine); needs API key + data-residency confirmation.

## 2026-07-02 — Phase 7: Import & cleaning ✅

**Did:** Upload wizard (admin-gated, `canImport`) staging into ImportBatch/ImportRow. Original file bytes in Supabase Postgres (`ImportBatch.rawFile Bytes`, user choice). Parse CSV (papaparse) + XLSX (exceljs) → `parseSpreadsheet`. Per-batch column mapping (`saveMapping`), validate + dedupe (`analyzeBatch`: email 0.95 / name 0.8 confidence, default resolution invalid→SKIP/strong→LINK/else CREATE_NEW), per-row human resolve, commit (LINK fills BLANK fields only, CREATE_NEW owned by importer entity, SKIP no-op, rawData never mutated). Status-driven wizard (MAPPING→VALIDATING→READY→COMMITTED). Pure `lib/import/{parse,mapping}.ts` unit-tested. 65 unit tests + e2e/import.spec.

**Verify:** `npm run verify` green (65 tests + build, no lint warnings); `npm run test:e2e` green (10). Reviewer PASS — no live-data mutation before commit, no overwrite on LINK, rawData preserved, admin-gated, no `any`.

**Learned / watch next time:**
- **File upload via server action:** `formData.get("file") instanceof File`; `Buffer.from(await file.arrayBuffer())` → Prisma `Bytes`. Works without special encType.
- **exceljs cell values** are a union (Date/hyperlink `.text`/richText `.richText`/formula `.result`) — needs a `cellToString` normalizer; `wb.xlsx.load(buffer as unknown as ExcelJS.Buffer)`.
- **SYSTEM_FIELDS `as const` union:** only some members have `required`, so guard access with `"required" in f && f.required`.
- Prisma `Json` field accepts `Record<string,string>` as `Prisma.InputJsonValue` (may need a cast).

**Addressed from review:** commitBatch now writes a per-person AuditLog (CREATE/UPDATE) in addition to the batch-level IMPORT row — satisfies CLAUDE.md "every mutation writes an AuditLog row."

**Non-blocking (reviewer):** dedupe candidate query capped at 2000 (fine for now); matchConfidence===0 would render "new" (bestMatch never returns 0, so moot).

## 2026-07-02 — Phase 8: Admin module & hardening ✅ (final phase)

**Did:** Consolidated admin at `/admin` with a role-gated nav: Entities (super), Users (provision + role/entity), Roles (read-only + counts), Tag categories, Expertise, Succession statuses, Access grants (super, read-only review), Audit log (filterable, ENTITY_ADMIN scoped to own entity), Settings (fieldGating toggle). Actions in `lib/admin/{entities,users,expertise,statuses}.ts` — each requireSession + capability + writeAudit. `guardEntityAdminScope` prevents ENTITY_ADMIN acting cross-entity or minting SUPER_ADMIN. New access helpers (canManageEntities/Users/ViewAudit/ViewGrants). SSO: env-gated Entra ID provider in `lib/auth/config.ts` (inert unless `AUTH_MICROSOFT_ENTRA_ID_ID` set). `docs/deployment-hardening.md` covers SSO, Azure STT (+ ar-QA confirm), AI residency (CONFIRM), wildcard subdomain/TLS, backups/retention, search perf. 66 unit tests + e2e/admin.spec.

**Verify:** `npm run verify` green (66 tests + build, no warnings); `npm run test:e2e` green (11). Reviewer PASS — no ENTITY_ADMIN escalation, no auth regression, every admin mutation audited. Whole 8-phase build confirmed to hang together on one requireSession + capability + writeAudit spine.

**Learned / watch next time:**
- **next-auth v5:** `Provider` type is from `next-auth/providers`, not `next-auth`. Env-gate optional providers with `...(process.env.X ? [Provider] : [])`.
- **Playwright `getByText` doesn't match `<input>` values** — a name shown in a rename `<input defaultValue>` needs `locator('input[value="…"]')`, not `getByText`.

**Addressed from review (hardening):** `createUser` now requires an 8+ char password (no silent default); `updateEntity` has a not-found guard (consistency with updateUser/updateMappingStatus).

**Deferred (need external systems, documented):** live SSO (Entra app registration), Azure AI Speech STT, pinned AI inference location for data residency, wildcard subdomain + TLS, Supabase PITR/backups.

---

## Build complete — Phases 0–8 all green, reviewed, committed.

## Phase 2 (R3) — Analytics, decision-support, validated profiles (2026-07-04)
- Fixed Phase 1 open issue: migration checksum drift. Pinned migration SQL to LF via .gitattributes, realigned recorded checksums (prisma/fix-checksums.mjs); `prisma migrate status` clean.
- P2.3 Entity-validated profiles: Person.validationStatus (UNVERIFIED/VERIFIED/NEEDS_UPDATE) + validatedBy{Id,EntityId} + validatedAt (migration 20260704120000_person_validation). lib/validation/{score,queries,actions}. Profile validation strip + admin queue at /admin/validation. canValidateProfiles gate. Every change audited (resourceType PersonValidation).
- P2.1 Operational analytics: lib/insights/queries.ts (getOperationalAnalytics) + /insights page (directory, engagement trend + by type, coverage, themes, expertise, succession pipeline, data quality).
- P2.2 Chair/ED decision-support: streamed executive briefing (lib/insights/executive.ts, /api/insights/executive, components/insights/ExecutiveBriefing.tsx) — Haiku live + local fallback, bullet points.
- Bilingual EN/AR (dict/insights.ts, dict/validation.ts). Gate green: typecheck, lint, 72 tests, build. Verified end-to-end in preview (validate action updates DB + writes audit).

## Phase 3 (R4) — Marketplace, skill-gap, decision-support, integrations, PWA (2026-07-04)
- Schema: Opportunity + OpportunityExpertise + OpportunityMatch (+ 3 enums); PositionMapping.appointedAt/appointedById (migration 20260704140000_marketplace_appointments). migrate status clean.
- P3.1 Skill-gap: lib/insights/gaps.ts (getPortfolioGaps) + Portfolio-gaps section on /insights (under-covered themes w/ severity, thin expertise areas).
- P3.2 Talent marketplace: deterministic matcher (lib/marketplace/matching.ts, unit-tested), lib/marketplace/{queries,actions}, /marketplace board + /marketplace/new (post + auto-match) + /marketplace/[id] (ranked candidates, fit %, rationale, contact, stage pipeline, re-run). Audited.
- P3.3 Decision-support: lib/decision/compare.ts (readiness heuristic) + /compare (side-by-side, Top badge); appointCandidate/unappointCandidate in succession/actions (position -> FILLED, audited); Appoint + Compare on position detail.
- P3.4 External integration + entity dashboards: getEntityDashboards + "By entity" section on /insights; /admin/integrations connector catalog (LinkedIn/ORCID/Crossref/Scopus/News, framework-off, honest copy).
- P3.5 Mobile/PWA: app/manifest.ts + public/icon.svg + viewport themeColor + appleWebApp. App already responsive; now installable.
- Bilingual EN/AR (dict/marketplace, decision, integrations + insights/validation additions). Gate green: typecheck, lint, 76 tests, build. Verified end-to-end in preview (marketplace matches, compare, appointment -> FILLED + audit, integrations, manifest).

## Roadmap completion — Projects, assistant, cross-entity tasks, data-quality, reporting (2026-07-04)
- F.2 Project entity: Project + ProjectMember (+ ProjectStatus enum); Interaction.projectId link (migration 20260704160000_projects). lib/projects/{queries,actions}, /projects list + new + detail (team management, edit panel, linked interactions). Nav link. Audited.
- P2.4 Cross-entity task visibility: getTasksForSubject; person profile now shows Projects + Related tasks (all entities).
- P2.5 Data-quality benchmarks: lib/quality/benchmarks.ts (targets: completeness 80, validation 60, email 90, freshness 70), /admin/data-health (benchmark cards w/ meets/below + target marker, completeness distribution, field coverage).
- P3.6 Operating model + reporting standards: lib/reports/{format,csv}, /api/reports/[type] CSV export (people/engagements/succession/projects), /admin/reports (download templates + operating-model bullets).
- F.1 Conversational assistant: lib/assistant/tools.ts (searchDirectory + directorySnapshot), /api/assistant (Claude tool-use loop, keyword fallback), components/assistant/Chat.tsx, /assistant. Nav link.
- Bilingual EN/AR (dict/projects, quality, reports, assistant). Gate green: typecheck, lint, 79 tests, build. Verified in preview: projects board+detail, assistant reply, data-health benchmarks, CSV export (310 rows). FULL ROADMAP COMPLETE.

---

## Entity re-architecture + inferred skills (2026-07-07)

Client-directed reframe: organization == entity (a consumer that can request experts). See
`loop/decisions.md` "Entity re-architecture" (overrides the "orgs don't log in" model and
resolved question #2's read-open rule).

**Did (shipped, each phase migrated + seeded + verified end-to-end via Playwright, gate green
79 tests + build, deployed to Vercel prod):**
- **Inferred skills** (commit 2398bf2): `lib/intelligence/skills.ts` maps 52 expertise areas to
  granular skills + role skills, deterministic confidence. `prisma/skills-seed.ts` backfilled
  all 310 people (avg 8), preserving crafted persona skills. Profile sidebar "Inferred skills"
  card (name + % + coral bar), EN/AR.
- **UI/theming** (commits c8f42b7, 6314412, 8c42657, 7d1b19b): card + selected-nav invert to
  `--primary` on hover/active (globals.css + NavMenu); tasks board colour-coded per status and
  fitted (full-bleed 88rem, floated priority chip); insights charts animate on scroll-in
  (IntersectionObserver, reduced-motion safe).
- **PersonEntity many-to-many** (commit 91028c8, migration 20260706184953): expert visible only
  to linked entities. `lib/access/visibility.ts` (raw-SQL predicate + Prisma where + canSeePerson)
  applied to search, people list, featured, profile route (404), org affiliated people,
  intelligence, help/assistant chatbots, compare. Profile "Entities" manager (link/unlink,
  owner-admin/super). `prisma/entity-links-seed.ts` backfilled from interactions + owner.
- **Org == entity** (commit 913da40, migration 20260706190000): `QFEntity.organizationId` + `isMain`.
  `prisma/entities-from-orgs-seed.ts` created 1 entity per org (79) + Qatar Foundation main entity
  (holds super). Entities admin now lists all 82.
- **Per-entity logins** (commit f8011f9): `prisma/entity-admins-seed.ts` — one ENTITY_ADMIN per
  entity (`admin.<slug>@qf.test / Passw0rd!`, 80 created). SSO deferred until client IdP.
- **Expert-request workflow** (commit d32d672, migration 20260706193000): `ExpertRequest` model.
  `/catalog` limited catalogue (name/region/expertise only), `lib/requests/{queries,actions}`,
  request → `/admin/requests` (super) → approve links expert (PersonEntity) + unlocks profile.
  Marketplace restricted to QF main entity. `SessionContext` now carries entityName + entityIsMain.
- **Admin hierarchy** (commit dea91d3): super manages all; entity admin only its own entity.
  Global config super-only (hidden + `requireSuperAdmin` guard on roles/tags/expertise/statuses/
  integrations/settings/reports; entities/grants already). Users, governance, validation,
  data-health scoped to entity/visible experts; audit already scoped.

**Verified:** WISE admin cannot see a QF-R&D-only expert (profile 404 + absent from search) while
super can + sees the Entities manager; catalogue request → super approve → expert appears in that
entity's People; entity /marketplace redirects, super's does not; entity admin admin-sidebar has 5
items and /admin/roles redirects while /admin/users shows only its own user; super sidebar 15 items
incl. Requests, /admin/users shows all 84.

**Deferred:** live SSO (needs client Entra ID / IdP) + login-page factoring; search/pagination for
super-admin views that list all 82 entities.

**Also (non-app deliverables):** two DXC-branded ~30-slide decks mapping the R1–R4 roadmap to the
delivered Xperience solution with live app screenshots — one via the uploaded `sap-proposal` skill
(`Downloads/Xperience-DXC-Roadmap.pptx`, python-pptx), one via the `dxc-presentations` skill (staged,
not yet built). Screenshots captured with Playwright against prod.
