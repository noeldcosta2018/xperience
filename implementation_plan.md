# Implementation Plan — Phase 7: Import & Cleaning

**Goal:** Upload Excel/CSV → stage in ImportBatch/ImportRow (Supabase Postgres, original file bytes kept in the DB) → map columns → validate → match/dedupe against existing profiles with confidence → per-row human resolve (link/create/skip) → commit, with the raw source row preserved on every ImportRow.

**Mode:** Antigravity C, delegated. Build + gate + review + commit.

**Verify criterion (tasks.md):** an Excel of past collaborators imports, dedupes against existing profiles, links in without duplicates, and rawData is preserved.

**Decisions:** Import gated to admins (SUPER_ADMIN/ENTITY_ADMIN — decision #5 "likely admin-level"). Original file bytes stored in Supabase Postgres (user choice). Parsing: `exceljs` (xlsx) + `papaparse` (csv). New Person rows owned by the importer's entity (Phase 5 ownership).

## 1. Schema + migration
- `ImportBatch`: add `rawFile Bytes?`, `mimeType String?`, `headers String[]`, `mapping Json?`.
- `ImportRow`: add `error String?` (validation issue).
- Migration (hand-fix the generated-column drift as before).

## 2. Parsing + access
- `[NEW] lib/import/parse.ts` — `parseSpreadsheet(buffer, fileName) → { headers: string[]; rows: Record<string,string>[] }` (xlsx via exceljs, csv via papaparse). Pure-ish (buffer in, data out) → unit-testable with a CSV buffer.
- `lib/access/can.ts`: `canImport(role)` = SUPER_ADMIN | ENTITY_ADMIN.
- `[NEW] lib/import/mapping.ts` (pure) — the mappable system fields, `applyMapping(rawRow, mapping)`, `validateRow(mappedRow)` (required: fullName), `matchConfidence(mappedRow, existing)` (email exact → 0.95, name exact → 0.8, else null) + default resolution. Unit-tested.

## 3. Queries + actions
- `[NEW] lib/import/queries.ts` — `listBatches`, `getBatch` (with rows), counts.
- `[NEW] lib/import/actions.ts` (all gated `canImport`, audited):
  - `createBatch(formData)` — read file bytes, store rawFile+mimeType+headers, parse, create ImportBatch (status MAPPING) + one ImportRow per row (`rawData` = header→value). redirect to batch.
  - `saveMapping(batchId, formData)` — store `mapping`; compute `mappedData` per row; status VALIDATING.
  - `runValidation(batchId)` — set `error` on bad rows; status READY-ish.
  - `runMatching(batchId)` — per row set `matchCandidateId`/`matchConfidence` vs existing Person; set default `resolution` (LINK if strong match else CREATE_NEW; SKIP if invalid); update batch counts.
  - `setRowResolution(rowId, resolution)` — human override.
  - `commitBatch(batchId)` — LINK→update existing (fill blanks); CREATE_NEW→create Person (ownerEntityId = ctx entity); SKIP→nothing. Preserve rawData. status COMMITTED. audit IMPORT.

## 4. UI
- `[NEW] app/(app)/import/page.tsx` — batch list + upload form (file input, source). Admins only.
- `[NEW] app/(app)/import/[id]/page.tsx` — step-driven by batch status: a burgundy step indicator (Upload→Map→Validate→Match/Resolve→Commit); mapping form; Validate/Match buttons; resolve table (raw vs match + confidence + per-row resolution select); Commit button; post-commit summary with links.
- TopNav: "Import" for admins.

## 5. Tests
- **Vitest:** `parseSpreadsheet` on a CSV buffer (headers+rows); `applyMapping`/`validateRow`/`matchConfidence` matrix; `canImport`.
- **Playwright e2e (`import.spec.ts`, as super):** create an existing person; upload a CSV (via `setInputFiles` with a generated file) containing that person (should dedupe/LINK) + a new person (CREATE_NEW); map columns; validate; match; resolve; commit → assert the new person exists, no duplicate of the existing one, and a row's rawData is preserved.

## Execution order → task.md
1. deps (exceljs, papaparse, @types/papaparse) → 2. schema + migration → 3. parse.ts + mapping.ts (pure) + units → 4. can.ts → 5. queries → 6. actions → 7. pages + nav → 8. e2e → 9. GATE verify + test:e2e → 10. reviewer → 11. bookkeeping → PHASE-COMPLETE.

## Notes
- File bytes in Postgres via Prisma `Bytes` (bytea). Fine for dev-scale imports.
- Nothing commits until the human clicks Commit; raw rows preserved before and after.
