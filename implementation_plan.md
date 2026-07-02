# Implementation Plan — Phase 2: Profiles

**Goal:** Working Person and Organization profiles with the **two separate timelines** (career affiliations vs QF interactions), create/edit/soft-delete, affiliation add/close (never delete), interaction add/edit/soft-delete, expertise assignment, and the reusable **VoiceInput** component wired into long-text fields. Everything on-brand (burgundy) and every mutation writes an AuditLog row.

**Mode:** Antigravity C. Halt for approval before execution.

**Access rule this phase (interim, per access-control.md build note):** logged-in users read full profiles (gating OFF); writes gated by role — EDITOR/ENTITY_ADMIN/SUPER_ADMIN edit profiles & affiliations; CONTRIBUTOR+ add interactions; VIEWER read-only. Full grant model is Phase 5. Soft-delete only (`deletedAt`), never hard-delete.

---

## Scope boundaries (to keep the phase honest)
- **Tag assignment UI → Phase 4** (roadmap puts "assign multiple tags" there). Phase 2 **displays** tags and assigns **expertise** (taxonomy already seeded). See Q2.
- **Search/filters → Phase 3.** Phase 2 ships minimal `/people` and `/organizations` **list** pages (newest first) just for navigation to profiles.
- **Modals → Phase 8 polish.** Affiliation/interaction add/edit use inline forms / dedicated sections now (server-action friendly, robust), styled as cards.
- **Field gating stays OFF** (decision #2).

## 1. Brand theme + app shell (see Q1)
- `[MODIFY] app/globals.css` — set shadcn CSS variables to the palette: primary Oryx burgundy `#660033`, dark burgundy `#4A0024`, canvas `#F7F5F3`, card white, gold accent `#B79A5B`, borders `#E5E1DC`.
- `[MODIFY] app/layout.tsx` — Plus Jakarta Sans via `next/font/google`; keep RTL-ready.
- `[NEW] components/app/TopNav.tsx` — burgundy top bar (entity name, user, role) per Block 0. Used by an `app` route group layout.
- `[NEW] app/(app)/layout.tsx` — authed shell (redirects to /login if no session) + TopNav.

## 2. Data access + domain helpers (pure, unit-testable)
- `[NEW] lib/directory/affiliations.ts` — `deriveIsCurrent(endDate)`, `closeAffiliationData(endDate)`, sort newest-first. Pure.
- `[NEW] lib/access/can.ts` — `canEditProfiles(role)`, `canAddInteractions(role)`, `canDelete(role)`. Pure (interim; Phase 5 replaces).
- `[NEW] lib/directory/queries.ts` — server: `getPerson(id)` (with affiliations→org, expertise, tags, interactions fetched **separately**), `getOrganization(id)` (with ALL affiliations past+present→person, interactions, tags), `listPeople()`, `listOrganizations()`. Active queries filter `deletedAt: null`; profile pages may load archived to show the banner.
- `activeFilter = { deletedAt: null }` shared constant (tested).

## 3. Server actions (each calls writeAudit)
`[NEW] lib/directory/actions.ts`:
- People: `createPerson`, `updatePerson`, `softDeletePerson`, `restorePerson`.
- Orgs: `createOrganization`, `updateOrganization`, `softDeleteOrganization`, `restoreOrganization`.
- Affiliations: `addAffiliation` (links to an existing org; sets isCurrent from endDate), `closeAffiliation` (set endDate + isCurrent=false — never delete).
- Interactions: `addInteraction`, `updateInteraction`, `softDeleteInteraction`.
- Each: check session + role capability, mutate, `writeAudit({action, resourceType, resourceId, before/after})`, `revalidatePath`.

## 4. VoiceInput (reusable, engine interface)
- `[NEW] lib/voice/engine.ts` — `VoiceEngine` interface (`start(onResult, onEnd)`, `stop()`, `isSupported`), `createVoiceEngine(lang)` returning a **Web Speech API** engine in the browser (dev) or an unsupported no-op when absent. Locale: English now, Arabic (`ar-QA`) selectable — production Azure Speech swap deferred (decision #7). Pure-ish factory, unit-testable for the unsupported path.
- `[NEW] components/voice/VoiceInput.tsx` — client: a mic button beside a field; appends transcript via callback. `data-testid="voice-input"`.
- Wire into: Person **bio** + **notes**, Organization **notes** + **description**, Interaction **description**.

## 5. Forms + pages
Client form components using the server actions, styled as cards:
- `[NEW] components/directory/PersonForm.tsx`, `OrganizationForm.tsx`, `AffiliationForm.tsx`, `InteractionForm.tsx`, `ExpertisePicker.tsx`.
- Pages (under `app/(app)/`):
  - `people/page.tsx` (list), `people/new/page.tsx`, `people/[id]/page.tsx` (profile — header, gated-look contact card [shown, not gated in v1], **two separate timeline sections**, expertise, tags display, Archived banner if deleted), `people/[id]/edit/page.tsx`.
  - `organizations/page.tsx`, `organizations/new/page.tsx`, `organizations/[id]/page.tsx` (details + **affiliated people past & present** + interactions + tags), `organizations/[id]/edit/page.tsx`.
- Affiliation/interaction add + close/soft-delete live as sections on the person (and org for interactions) profile pages.
- shadcn components to add: `input, textarea, label, card, badge, select` (Button exists).

## 6. Tests — the Phase-2 gate
- **Vitest units:** `deriveIsCurrent`/`closeAffiliationData`; `activeFilter`; `can.ts` capability matrix; a pure `buildPersonTimelines(affiliations, interactions)` proving the two lists stay **separate** (never merged); voice engine unsupported-path.
- **Playwright e2e (seeded DB, login as super@qf.test):**
  1. Create an organization, create a person, add a **current** affiliation to that org + a **past** one, add an interaction → person profile renders **two distinct timeline sections** (assert both, with the affiliation and interaction content in their own sections, not merged); the org profile lists the person under affiliated people (past + present).
  2. Soft-delete the person → `/people` list no longer shows them, but the profile still loads with an **Archived** banner (row stays).
  3. VoiceInput mic button is present on the bio field.

## Files summary
`[MODIFY]` app/globals.css, app/layout.tsx, package.json (shadcn comps), prisma/seed.ts (add a few sample Tags for display).
`[NEW]` app/(app)/layout.tsx + people/** + organizations/**, components/app/TopNav.tsx, components/directory/*, components/voice/VoiceInput.tsx, components/ui/* (added), lib/directory/{affiliations,queries,actions}.ts, lib/access/can.ts, lib/voice/engine.ts, tests/*.test.ts, e2e/profiles.spec.ts.

## Execution order → `task.md`
1. Theme + fonts + app shell/layout → 2. add shadcn comps → 3. pure helpers (affiliations, can, timelines) + unit tests → 4. queries → 5. actions (+audit) → 6. VoiceInput + engine → 7. Person pages/forms → 8. Organization pages/forms → 9. affiliation/interaction sections → 10. seed sample tags → 11. e2e → 12. **GATE** verify + test:e2e → 13. reviewer → 14. bookkeeping → `PHASE-COMPLETE: Phase 2`.

---

## Questions to confirm before I build

**Q1 — Apply the burgundy brand theme now, or stay minimal until Phase 8?** The Stitch pack gives a full palette + Plus Jakarta Sans. Applying it now (CSS variables + font + a burgundy top nav) is cheap and sets the visual language for every later screen; deep polish still happens in Phase 8. Recommend applying it now.

**Q2 — Tag *assignment* in Phase 2 or Phase 4?** The roadmap puts "assign multiple tags to a profile" in Phase 4 (with tag CRUD). I recommend Phase 2 **displays** tags + assigns **expertise** only, and full tag assignment lands in Phase 4. (Alternative: pull basic tag assignment forward into Phase 2.)

**Note (no action needed):** interim write-permission gating (EDITOR+ edits, CONTRIBUTOR+ adds interactions, VIEWER read-only) is a placeholder until the Phase 5 grant model; profiles remain readable to all authenticated users.
