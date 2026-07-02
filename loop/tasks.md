# Tasks

The build, broken into small verifiable tasks. One task per loop iteration. Work top to bottom. Do not start a phase until the previous one is checked off and reviewed.

Each phase ends with a verification gate. A task is only `[x]` when `npm run verify` (typecheck + lint + tests + build) is green and a meaningful test covers it. UI tasks also need a Playwright screenshot check.

Decisions in `loop/decisions.md` override `docs/`.

---

## Phase 0 — Repo and loop baseline
*(Skip any of these the antigravity scaffold already did.)*
- [x] Init git repo. Next.js (App Router) + TypeScript, Tailwind + shadcn/ui.
- [x] Prisma installed and pointed at the Supabase Postgres connection string. `.env` set up. `prisma generate` runs.
- [x] Test stack: Vitest for unit/integration, Playwright for e2e and screenshots. Eslint + tsc.
- [x] `npm run verify` script = typecheck + lint + test + build, all green on the empty app.
- [x] Seed script scaffolded (empty but runnable).
- **Verify:** `npm run verify` passes on a clean checkout. ✅ (typecheck + lint + 2 tests + build all green; Playwright e2e passes)

## Phase 1 — Foundation (model + auth + tenant)
- [x] Prisma schema for all entities: Person, Organization, Affiliation, Interaction, Tag, TagCategory, TagAssignment, Expertise, PersonExpertise, Position, PositionMapping, MappingStatus (lookup), QFEntity, User, Role, AccessGrant, ImportBatch, ImportRow, AuditLog. Enums and indexes per data-model.md.
- [x] Migration checked in. (`prisma/migrations/20260702105408_init`, applied to Supabase)
- [x] Auth.js email/password (Credentials). Session carries userId, qfEntityId, roleId. Provider behind a thin abstraction for later SSO.
- [x] Subdomain middleware: read slug, resolve QFEntity, attach to context. Local dev override. (Next 16 `proxy.ts`)
- [x] AuditLog write helper. Every mutation from here on calls it.
- [x] Seed: QF entities (WISE, R&D), the five roles, test users, default MappingStatus set, a few TagCategories.
- **Verify (tests):** login through an entity sets the right entity + role in the session; middleware resolves a slug to an entity; a sample mutation writes an AuditLog row. ✅ (20 unit tests + 3 e2e; `npm run verify` + `test:e2e` green; reviewer PASS)

## Phase 2 — Profiles
- [x] Person profile: details, two **separate** timelines (affiliation history, QF interaction history), tags (display), expertise.
- [x] Organization profile: details, list of everyone ever affiliated (past and present), interactions, tags (display).
- [x] Create / edit / soft-delete for Person and Organization (set deletedAt, never hard-delete).
- [x] Affiliations: add, set current (endDate null, isCurrent), close out (set endDate). Never delete.
- [x] Interactions: add, edit (add/soft-delete this phase), soft-delete.
- [x] Reusable VoiceInput component: mic button behind an engine interface (Web Speech API in dev). Wired into bio, notes, org description/notes, and interaction-description.
- **Verify:** build a person with past + current affiliations and interactions; the two timelines render separately and never merge; an org shows its affiliated people; soft-delete sets deletedAt and the row stays. ✅ (28 unit tests + 4 e2e incl. profiles.spec; verify + test:e2e green; reviewer PASS)
  - Note: tag *assignment* deferred to Phase 4 (roadmap); Phase 2 displays tags + assigns expertise. Interim write-gating until Phase 5.

## Phase 3 — Search
- [x] Combined search across people and organizations.
- [x] Filters: free text, expertise (from taxonomy), region, local/international, org type, current affiliation, tags, previous QF involvement.
- [x] Postgres full-text (tsvector + GIN) and pg_trgm for fuzzy names.
- [x] Voice search: the VoiceInput component on the directory search bar.
- **Verify:** a climate-policy expert is findable by expertise + region + QF involvement in one place; filters compose correctly. ✅ (33 unit tests + 5 e2e incl. search.spec; verify + test:e2e green; reviewer PASS, SQL-injection safety confirmed)

## Phase 4 — Tags and strategic mapping
- [x] TagCategory and Tag CRUD in admin (no hardcoded lists). (SUPER_ADMIN + ENTITY_ADMIN; archive over delete)
- [x] Assign multiple tags to a profile. (TagManager on person & org; CONTRIBUTOR+)
- [x] Filter the directory by tag and by category.
- [x] Optional link from an interaction to an initiative tag. (built)
- **Verify:** one profile carries three tags across categories at once; the directory filters by each. ✅ (36 unit tests + 6 e2e incl. tags.spec; verify + test:e2e green; reviewer PASS)

## Phase 5 — Access control *(supervise closely, Opus)*
- [x] Role baseline permissions enforced (SUPER_ADMIN, ENTITY_ADMIN, EDITOR, CONTRIBUTOR, VIEWER).
- [x] Ownership defaults: owning entity gets full edit, others get baseline. (ownerEntityId + backfill)
- [x] Per-profile AccessGrant (entity-level), controlling edit/full. (AccessManager on profiles)
- [x] No field-level read gating. Add the admin `fieldGatingEnabled` flag (default off) as the future switch only. (flag + admin toggle; nothing consumes it)
- [x] Grants write AuditLog. (GRANT on create, DELETE on revoke)
- **Verify:** one team has full edit on a profile while another is view-only on the same profile; read stays open; edit respects role + grant + ownership; granting writes an audit row. ✅ (47 unit tests incl. policy matrix + 7 e2e incl. access.spec; verify + test:e2e green; reviewer PASS — no authorization bypass)

## Phase 6 — Succession
- [x] Register positions (ENTITY_ADMIN / SUPER_ADMIN). Positions visible to all entities.
- [x] Map candidates from the directory to a position. Several per position.
- [x] Status on each mapping via the MappingStatus lookup (admin-editable).
- [x] Position board: candidates grouped by status.
- [~] AI matching — pgvector/embeddings: DEFERRED to the production engine (keyless build). See note.
- [~] AI matching — retrieve top candidates by similarity: heuristic overlap in the keyless engine; pgvector similarity is the documented slot-in.
- [x] AI matching — re-ranks the shortlist + one-line rationale per candidate; top-N only; demographic/protected attributes excluded. (Claude re-rank is the documented slot-in; keyless HeuristicMatchEngine ships as default.)
- [x] AI matching — suggested-candidates panel; a human confirms to create a PositionMapping; AI never maps automatically.
- [x] AI matching — log each suggestion run (criteria + ranked output) to AuditLog.
- **Verify:** open a seat, shortlist candidates from the directory, move each through status; the same person sits in two positions at different statuses; status changes write AuditLog. ✅ (e2e/succession.spec)
- **Verify (AI):** open a position, get ranked suggestions each with a rationale; a human confirms one into a mapping; the run is audited; protected attributes are not part of the signal. ✅ (e2e/matching.spec + signal fairness unit test)
  - **AI note (delegated decision):** built KEYLESS — MatchEngine interface + deterministic HeuristicMatchEngine (no external calls, no keys). Production pgvector + Claude re-rank is a documented slot-in behind the same interface, NOT activated: no API keys and docs flag data-residency as unconfirmed (CONFIRM in decisions #8). Turning it on = wire PgVectorClaudeMatchEngine + key + residency sign-off. 60 unit tests (incl. policy + fairness + cross-entity guard) + 9 e2e; reviewer PASS.

## Phase 7 — Import and cleaning
- [x] Upload wizard: ImportBatch + ImportRow staging. Original file bytes in Supabase Postgres (user choice).
- [x] Column mapping, saved per batch.
- [x] Validation: required fields, formats, flag bad rows.
- [x] Match and dedupe against existing profiles (name, contact) with confidence scores.
- [x] Human resolve per row: link, create new, skip.
- [x] Commit. Raw source row preserved on each ImportRow; per-person audit on commit.
- **Verify:** an Excel of past collaborators imports, dedupes against existing profiles, links in without duplicates, and rawData is preserved. ✅ (65 unit tests + 10 e2e incl. import.spec; verify + test:e2e green; reviewer PASS — no live-data mutation before commit, LINK fills blanks only)

## Phase 8 — Admin module and hardening
- [x] Admin: entities, users (provision + assign entity/role), roles, tag categories + tags, expertise taxonomy, succession status stages, access grants, the fieldGatingEnabled flag, placeholder SSO/auth-method config.
- [x] Audit review screens. (filterable; ENTITY_ADMIN scoped to own entity)
- [x] Backups and retention notes. Wildcard subdomain + TLS for Azure. Search performance pass. Access edge cases. (docs/deployment-hardening.md)
- [x] SSO provider slot-in (Entra ID) wired behind the auth abstraction. (env-gated, inert by default)
- [~] Swap STT to Azure AI Speech for production; confirm the Arabic locale. (documented; behind VoiceEngine interface — needs Azure key)
- [~] Confirm and pin the AI inference location for data residency. (documented CONFIRM; behind MatchEngine interface)
- **Verify:** each admin section does CRUD and writes AuditLog; adding a tag category, a status stage, or an expertise needs no code change. ✅ (66 unit tests + 11 e2e incl. admin.spec; verify + test:e2e green; reviewer PASS — no ENTITY_ADMIN escalation, no auth regression)

---

### Note on admin CRUD
Phases 4 and 6 need lookup data (tags, statuses) that lives in admin. Build the **minimal** CRUD for each lookup when its phase needs it, then consolidate and polish the full admin UI in Phase 8.
