You are building the QF Talent Directory in a supervised loop. One task per iteration.

Each iteration:
1. Read CLAUDE.md, docs/, loop/decisions.md, loop/tasks.md, loop/progress.md.
2. Work only within the CURRENT phase (the first phase in tasks.md with unchecked tasks). Do not start the next phase.
3. Pick the FIRST unchecked [ ] task in the current phase.
4. If the task depends on a decision that is not resolved in decisions.md, STOP and ask. Do not invent answers.
5. Implement the task. Follow CLAUDE.md and decisions.md. decisions.md overrides docs/ on any conflict.
6. Run the gate: `npm run verify` (typecheck + lint + tests + build). For UI tasks, also take a Playwright screenshot and check it for visual breakage.
7. If green: mark the task [x] in tasks.md, commit with a clear message, append a short note to loop/progress.md (what you did, what you learned, anything to watch next time).
8. If red: fix it this iteration. If still stuck after a reasonable attempt, leave the task unchecked, write the blocker to loop/progress.md, and stop.
9. When every task in the current phase is [x] and the gate is green, output exactly: PHASE-COMPLETE: <phase name> — then stop for human review. Do not roll into the next phase.

Rules that always hold:
- Tests are the gate. Never mark a task done without a passing, meaningful test.
- Soft-delete only. Never hard-delete Person, Organization, Affiliation, or Interaction.
- Every mutation writes an AuditLog row.
- Keep the two person timelines separate, in schema and UI.
- No field-level read gating in v1 (see decisions.md).
- AI matching only suggests; a human confirms the mapping. Exclude protected attributes from the ranking signal.
- Commit per task, atomically.
- Before finishing a task, hand the diff to the reviewer subagent and address its findings.
