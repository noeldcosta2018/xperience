# Implementation Plan — Phase 6: Succession + AI Matching

**Mode:** Antigravity C. User delegated the decisions ("do what you think is best"). Built in two increments, each gated + reviewed + committed.

**Verify criteria (tasks.md):**
- Open a seat, shortlist candidates from the directory, move each through status; the same person sits in two positions at different statuses; status changes write AuditLog.
- (AI) open a position, get ranked suggestions each with a rationale; a human confirms one into a mapping; the run is audited; protected attributes are not part of the signal.

**Delegated decisions I'm taking:**
- **Position + mapping mutations:** SUPER_ADMIN, or ENTITY_ADMIN of the position's owning entity (`canManagePosition`). Positions are shared/visible to all authenticated users (decision #3). Registering = ENTITY_ADMIN/SUPER_ADMIN (decision #5).
- **Mapping status:** the admin-managed `MappingStatus` lookup (already seeded). Board groups by non-terminal statuses; terminal (Declined/Not Selected) shown in a muted area.
- **AI matching = keyless by default.** A `MatchEngine` interface with a deterministic `HeuristicMatchEngine` (scores overlap of expertise/tags/region/QF-involvement vs the position's criteria/type/tags; excludes protected attributes: gender + Demographic-category tags). No external calls, no keys, deterministic → unit-testable. The production `PgVectorClaudeMatchEngine` (embed → retrieve top-N → Claude re-rank + rationale) is documented and slots in behind the same interface, activated by an API key + data-residency sign-off. Every suggestion run is audited.

---

## 6a — Succession core
- `lib/access/can.ts`: `canRegisterPositions(role)` = SUPER_ADMIN | ENTITY_ADMIN. Server checks also verify entity ownership for ENTITY_ADMIN.
- `[NEW] lib/succession/queries.ts`: `listPositions` (all, + candidate counts + owner entity), `getPosition` (+ mappings → person + status), `listActiveMappingStatuses`, `getPositionForBoard`.
- `[NEW] lib/succession/actions.ts`: `createPosition` (owner = ctx entity), `updatePosition`, `mapCandidate` (PositionMapping, default = first non-terminal status; dedupe person per position), `setMappingStatus` (audit STATUS_CHANGE), `removeMapping`. Guard: `assertCanManagePosition(ctx, positionId)` (super, or entity-admin of the owning entity) + writeAudit on each.
- Pages under `app/(app)/positions/`: `page.tsx` (list, "Register position" for admins), `new/page.tsx`, `[id]/page.tsx` (board: columns by status + muted terminal area; per-candidate status select; "Map candidate" panel), `[id]/edit/page.tsx`.
- `MapCandidatePanel` — reuse the directory people search, each result a "Map to position" action; already-mapped people marked.
- TopNav: add "Positions".
- Tests: unit (canRegisterPositions; a pure `groupMappingsByStatus`/`defaultMappingStatus` helper); e2e `succession.spec.ts` — register a position, map two candidates, move each through status, put one person on a second position at a different status, confirm status change persists.

## 6b — AI matching (keyless)
- `[NEW] lib/matching/engine.ts` — `MatchEngine` interface: `suggest(position, candidates) → { personId, score, rationale }[]`. `HeuristicMatchEngine` (pure, deterministic): builds a signal from candidate expertise/tags(non-demographic)/region/QF-involvement vs the position's required expertise/tags/type/criteria; **excludes** gender and Demographic-category tags; returns ranked top-N with a one-line rationale. Unit-tested, incl. a test that protected attributes don't change the ranking.
- `[NEW] lib/matching/actions.ts` — `suggestCandidates(positionId)`: load position criteria + eligible candidates (people, minus already-mapped), run the engine, **audit** the run (criteria + ranked output, action e.g. MAP/STATUS or a dedicated note), return suggestions. `confirmSuggestion(positionId, personId)` → creates a PositionMapping via `mapCandidate` (human-in-the-loop; AI never maps automatically).
- `[NEW] components/succession/SuggestionsPanel.tsx` — on the position board: "Suggest candidates" → ranked list each with score + rationale + "Add to shortlist" (calls confirmSuggestion).
- Production path documented: `PgVectorClaudeMatchEngine` (Supabase pgvector + embeddings + Claude re-rank) behind the same interface; env-gated. Not activated (no keys; data residency unconfirmed — docs flag CONFIRM).
- Tests: unit for HeuristicMatchEngine (ranking + fairness exclusion); e2e — open a position, get ranked suggestions with rationales, confirm one into a mapping, verify it appears on the board.

## Execution order → task.md
6a: can helper → queries → actions+guard → pages+board → map panel → nav → tests → GATE → reviewer → commit.
6b: engine+interface → actions → suggestions panel → tests → GATE → reviewer → commit → `PHASE-COMPLETE: Phase 6`.

## Notes
- Positions/mappings need no new migration (models exist since Phase 1). 6b adds no migration in the keyless build (pgvector column ships with the real engine later).
- Generated-column drift only bites migrations touching Person/Org — 6a/6b keyless add none.
