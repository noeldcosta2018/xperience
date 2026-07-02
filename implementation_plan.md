# Implementation Plan — Phase 3: Search

**Goal:** One combined directory search across people and organizations, with composable filters, backed by real Postgres full-text (`tsvector` + GIN) and `pg_trgm` fuzzy name matching, plus voice search on the directory bar.

**Mode:** Antigravity C. Halt for approval before execution.

**Verify criterion (tasks.md):** a climate-policy expert is findable by expertise + region + QF involvement in one place; filters compose correctly.

---

## Decisions I've defaulted (override if you want)
- **New `/directory` route** = the combined search (Stitch screen 4), primary entry. Keep the plain `/people` and `/organizations` list pages from Phase 2 for now.
- **Real FTS** per the task: generated `tsvector` columns + GIN, `pg_trgm` for fuzzy names — not ILIKE-only.
- Search **respects nothing extra for access** — v1 gating is off, all authenticated users see results (decision #2).
- Results ranked by FTS rank when a text query is present, else newest-updated.

## 1. Migration — FTS infrastructure
Add via Prisma where possible, hand-edit the generated SQL for the generated columns.
- `datasource` gains `extensions = [pgTrgm(map: "pg_trgm")]` + `previewFeatures = ["postgresqlExtensions"]` (if Prisma 7 still gates it); `CREATE EXTENSION IF NOT EXISTS pg_trgm`.
- **Person**: add `searchVector Unsupported("tsvector")?` + `@@index([searchVector], type: Gin)`; hand-edit migration so the column is `GENERATED ALWAYS AS (to_tsvector('simple', coalesce(fullName,'') ...bio, region, country)) STORED`. Add a `gin_trgm_ops` index on `fullName`.
- **Organization**: same, over `name, description, region, country`; trgm index on `name`.
- Flow: `prisma migrate dev --create-only --name search` → edit `migration.sql` (extension, GENERATED columns, trgm index ops) → `prisma migrate dev` to apply → `prisma generate`.
- Note: Prisma can't express `GENERATED` columns, so the generated-ness lives only in the migration SQL; schema keeps the `Unsupported("tsvector")?` field so no drift.

## 2. Search query layer
- `[NEW] lib/search/params.ts` — **pure**: `parseSearchParams(searchParams)` → normalized `SearchFilters` (q, scope All/People/Orgs, expertiseIds[], region, locationType, orgTypes[], tagIds[], currentAffiliation bool, qfInvolvement bool). Plus `hasActiveFilters()`, `toQueryString()`. Unit-tested.
- `[NEW] lib/search/query.ts` — server: `searchDirectory(filters)` → `{ people, organizations, counts }`.
  - Builds parameterized SQL with `Prisma.sql` fragments (no injection): people-id query joining `PersonExpertise`, `Affiliation` (current), `TagAssignment`, `Interaction` (QF involvement), with `searchVector @@ websearch_to_tsquery('simple', :q)` OR `fullName % :q` (trgm) when `q` present, ordered by `ts_rank`. Org-id query analogous (+ org type). Then hydrate the ids via Prisma `findMany` (with current affiliation + expertise for cards). Always applies `deletedAt IS NULL`.
  - Scope: People tab runs only the people query; Organizations tab only orgs; All runs both.

## 3. UI — /directory
- `[NEW] app/(app)/directory/page.tsx` (server) — reads `searchParams`, calls `searchDirectory`, renders: search bar, segmented All/People/Orgs, result count, result cards (person vs org, distinct but consistent — name, type badge, location marker, expertise, current affiliation line).
- `[NEW] components/search/SearchBar.tsx` (client) — text input bound to URL `?q=`, with the **VoiceInput** mic wired in (voice search); submits/updates query params.
- `[NEW] components/search/FilterPanel.tsx` (client) — expertise (multi), region (text), Local/International, org type (multi), tags (grouped), "has current affiliation", "previous QF involvement". Updates URL params (removable filter chips). Server re-queries on navigation.
- Add a "Directory" link to `TopNav`; point the home dashboard search at `/directory`.

## 4. Tests — the Phase-3 gate
- **Vitest units:** `parseSearchParams` (defaults, scope coercion, array params, booleans); `toQueryString` round-trip; `hasActiveFilters`; a pure `buildOrderClause`/`hasTextQuery` helper.
- **Playwright e2e (seeded + created via UI):** create an org, a person with expertise **Climate Policy** + region set + a QF interaction; go to `/directory`, filter by expertise=Climate Policy + region + "previous QF involvement" → the person appears (found in one place). Then tighten a filter that excludes them (e.g. wrong region) → they disappear (filters compose). Also assert the VoiceInput mic is present on the search bar.

## Files summary
`[MODIFY]` prisma/schema.prisma (+ Unsupported tsvector fields, Gin indexes, extension), a new migration, components/app/TopNav.tsx, app/page.tsx (search → /directory), prisma/seed.ts (ensure a Climate Policy expert exists for a deterministic demo, optional).
`[NEW]` lib/search/{params,query}.ts, app/(app)/directory/page.tsx, components/search/{SearchBar,FilterPanel}.tsx, tests/search.test.ts, e2e/search.spec.ts.

## Execution order → task.md
1. Schema + create-only migration → hand-edit SQL (extension, generated tsvector, trgm ops) → apply + generate → 2. `lib/search/params.ts` + unit tests → 3. `lib/search/query.ts` (raw FTS + hydrate) → 4. `/directory` page → 5. SearchBar (+voice) + FilterPanel → 6. TopNav/home wiring → 7. e2e → 8. GATE verify + test:e2e → 9. reviewer → 10. bookkeeping → `PHASE-COMPLETE: Phase 3`.

## Risk notes
- The generated-`tsvector` + Prisma `Unsupported` interplay is the fiddly part; if drift appears on the next `migrate`, the fix is to keep the column in schema as `Unsupported("tsvector")?` and never let Prisma rewrite it. I'll verify `prisma migrate status` is clean after applying.
- Raw SQL uses `Prisma.sql`/parameter binding only — no string interpolation of user input.
