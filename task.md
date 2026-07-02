# Phase 2 — Execution Checklist (Profiles) ✅

- [x] 1. Brand theme: globals.css burgundy palette + Plus Jakarta Sans (layout) + RTL-ready
- [x] 2. App shell: components/app/TopNav.tsx + app/(app)/layout.tsx (auth redirect)
- [x] 3. Add shadcn components: input, textarea, label, card, badge, select
- [x] 4. Pure helpers + unit tests: lib/directory/affiliations.ts, lib/access/can.ts, buildPersonTimelines, activeFilter
- [x] 5. lib/directory/queries.ts (getPerson/getOrganization/listPeople/listOrganizations; deletedAt filter)
- [x] 6. lib/directory/actions.ts server actions (person/org/affiliation/interaction) — each writes audit
- [x] 7. VoiceInput: lib/voice/engine.ts + components/voice/VoiceInput.tsx
- [x] 8. Person pages/forms: list, new, [id] profile (two timelines), edit
- [x] 9. Organization pages/forms: list, new, [id] profile (affiliated people past+present), edit
- [x] 10. Affiliation add/close + Interaction add/edit/soft-delete sections
- [x] 11. Seed a few sample Tags (for display); wire VoiceInput into bio/notes/description
- [x] 12. Tests: Vitest units + e2e/profiles.spec.ts
- [x] 13. GATE: npm run verify + test:e2e green
- [x] 14. Reviewer subagent PASS
- [x] 15. progress.md + tasks.md bookkeeping; PHASE-COMPLETE: Phase 2
