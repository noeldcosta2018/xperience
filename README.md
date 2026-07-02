# QF Talent Directory — project files

Drop-in set. The folder layout matches where each file belongs.

## Layout
- `CLAUDE.md` — project memory + build-loop rules. Read every session.
- `run-loop.sh` — optional unattended loop runner.
- `docs/` — the spec. Source of truth, except where `loop/decisions.md` overrides it.
  - `requirements.md`, `data-model.md`, `access-control.md`, `architecture.md`, `roadmap.md`, `glossary.md`
  - `ui/` — design reference: `qf-directory-home.html` (home page), `screen-prompts.md`, `home-page-copy.md`
- `loop/` — the build loop.
  - `decisions.md` — resolved decisions + the two added requirements (voice, AI matching). OVERRIDES `docs/`. Read first.
  - `tasks.md` — phased checklist. One task per iteration.
  - `prompt.md` — the loop driver.
  - `progress.md` — running log, appended each iteration.
  - `plans/` — per-phase implementation plans.
- `.claude/`
  - `commands/next-task.md` — the `/next-task` slash command.
  - `agents/reviewer.md` — the checker subagent.

## Skill
Install Antigravity 2.0 to `~/.claude/skills/antigravity/SKILL.md`, then activate it. It plans, halts for your approval, executes, and verifies.

## Run order
1. Phase 0: scaffold Next.js + Prisma (Supabase) + the test runner. Get `npm run verify` green on an empty app.
2. Plan mode (Opus) for Phase 1. Confirm `loop/tasks.md` still fits.
3. Switch to the cheaper model. Run `/next-task` once. Watch the whole iteration. Check the commit and the test.
4. Review at each `PHASE-COMPLETE`. Do not cross into Phase 5 (access control) unattended — run it on Opus, slowly.

## Added requirements
- Speech to text: voice search + dictation. Web Speech API in dev, Azure AI Speech in prod, English + Arabic.
- AI matching: ranks candidates for a position with a rationale; a human confirms the mapping; protected attributes excluded; every run audited.
