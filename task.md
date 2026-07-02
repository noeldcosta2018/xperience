# Phase 6 — Execution Checklist (Succession + AI matching)

## 6a — Succession core
- [ ] 1. can.ts: canRegisterPositions (SUPER_ADMIN | ENTITY_ADMIN) + units
- [ ] 2. lib/succession/queries.ts (listPositions, getPosition, listActiveMappingStatuses)
- [ ] 3. lib/succession/actions.ts (createPosition/updatePosition/mapCandidate/setMappingStatus/removeMapping) + assertCanManagePosition + audit
- [ ] 4. Pages: /positions (list), /new, /[id] (board), /[id]/edit
- [ ] 5. MapCandidatePanel (directory people search → map)
- [ ] 6. TopNav: Positions link
- [ ] 7. Tests: unit (canRegisterPositions, group/default status helpers) + e2e/succession.spec.ts
- [ ] 8. GATE verify + test:e2e; reviewer PASS; commit

## 6b — AI matching (keyless)
- [ ] 9. lib/matching/engine.ts (MatchEngine interface + HeuristicMatchEngine; excludes protected attrs) + units
- [ ] 10. lib/matching/actions.ts (suggestCandidates audited; confirmSuggestion → mapCandidate)
- [ ] 11. components/succession/SuggestionsPanel.tsx on the board
- [ ] 12. Tests: unit (ranking + fairness) + e2e (suggestions → confirm → board)
- [ ] 13. GATE verify + test:e2e; reviewer PASS; bookkeeping; PHASE-COMPLETE: Phase 6
