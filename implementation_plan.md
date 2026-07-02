# Implementation Plan — Phase 0: Repo & Loop Baseline

**Goal:** A clean, empty app that passes `npm run verify` (typecheck + lint + test + build) on a fresh checkout, with the toolchain the later phases need already wired.

**Mode:** Antigravity C (large task). Halt for approval before execution.

**Environment:** Node v24.15.0, npm 11.12.1, Windows. No git, no `package.json` yet. Scaffolding in place into the existing dir (which already holds `CLAUDE.md`, `docs/`, `loop/`, `README.md`).

---

## Decisions baked in (from `loop/decisions.md`)

- Stack: Next.js App Router + TypeScript, Tailwind + shadcn/ui, Prisma → Supabase Postgres, Auth.js (Credentials).
- Phase 0 is scaffold only. **No Prisma migration** here (that is Phase 1). `prisma generate` only needs a valid schema + a `DATABASE_URL` string — it does **not** require a live DB.
- `npm run verify` = `typecheck` + `lint` + `test` + `build`. Playwright e2e/screenshots run under a separate `test:e2e` script (Phase 0 has no real UI to screenshot).

---

## Files to create / touch

### Scaffold (via `create-next-app`)
- `[NEW] package.json`, `tsconfig.json`, `next.config.ts`, `.gitignore`, `eslint.config.mjs`, `postcss.config.mjs`
- `[NEW] app/` — default App Router pages (`layout.tsx`, `page.tsx`, `globals.css`)
- Tailwind v4 wired by create-next-app.

### shadcn/ui
- `[NEW] components.json`, `lib/utils.ts`, `components/ui/` (init only; no components pulled yet)

### Prisma
- `[NEW] prisma/schema.prisma` — datasource (postgresql) + generator only, **no models yet** (models land in Phase 1).
- `[NEW] prisma/seed.ts` — empty but runnable (`main()` that logs "seed: nothing yet" and exits 0).
- `[MODIFY] package.json` — add `prisma.seed` key.

### Test stack
- `[NEW] vitest.config.ts` — unit/integration, `jsdom` env.
- `[NEW] tests/smoke.test.ts` — one trivial passing test so `test` is meaningful, not empty.
- `[NEW] playwright.config.ts` + `[NEW] e2e/home.spec.ts` — loads `/`, asserts it renders (separate `test:e2e` script).

### Env & scripts
- `[NEW] .env` — placeholder `DATABASE_URL` + `DIRECT_URL` (Supabase pooled/direct pattern), `NEXTAUTH_SECRET` placeholder.
- `[NEW] .env.example` — same keys, no secrets, committed.
- `[MODIFY] package.json` scripts:
  - `typecheck`: `tsc --noEmit`
  - `lint`: `next lint`
  - `test`: `vitest run`
  - `test:e2e`: `playwright test`
  - `build`: `next build`
  - `verify`: `npm run typecheck && npm run lint && npm run test && npm run build`
  - `db:seed`: `prisma db seed`

### Git
- `[NEW]` `git init`, ensure `.gitignore` covers `.env`, `node_modules`, `.next`, `test-results`, `playwright-report`.
- Initial commit only if you ask — per instructions I will not commit unless told.

---

## Execution order (checklist → `task.md`)

1. Temporarily move `README.md` aside (create-next-app refuses a dir with a conflicting README), scaffold, restore ours.
2. `create-next-app` in place (TS, Tailwind, App Router, eslint, non-interactive).
3. `shadcn init` (non-interactive, neutral base).
4. Install Prisma + `@prisma/client`, `tsx`, Vitest + jsdom, Playwright.
5. Write `schema.prisma`, `seed.ts`, `.env`/`.env.example`, test configs + smoke tests.
6. Wire `package.json` scripts.
7. `prisma generate` — confirm it runs.
8. `git init` + `.gitignore` hygiene.
9. **Gate:** run `npm run verify` — must be green. Then `npm run test:e2e` against the dev/preview server.
10. Append to `loop/progress.md`; check off Phase 0 in `loop/tasks.md`; emit `PHASE-COMPLETE: Phase 0`.

---

## Two things I need you to confirm before I build

1. **Supabase credentials.** I do not have a real Supabase connection string. Phase 0 does not need a live DB (`prisma generate` works off a placeholder). Plan: put placeholder `DATABASE_URL`/`DIRECT_URL` in `.env` now, and you drop in the real Supabase strings at the start of Phase 1 (before the first migration). OK?

2. **Package/app name.** CLAUDE.md says rename freely. I'll use `qf-talent-directory` as the package name unless you want something else.

## Risks / notes
- Tailwind v4 is the current create-next-app default; shadcn/ui supports it. If you'd rather pin Tailwind v3, say so now — it changes the init flags.
- `next lint` is deprecated-ish in newer Next; if the scaffolded version routes lint through ESLint flat config, `lint` will call the ESLint CLI instead. Either way `verify` stays green.
