# Phase 0 — Execution Checklist

- [x] 1. `.env` filled with Supabase pooled + direct URLs and NEXTAUTH_SECRET
- [x] 2. Scaffold Next.js (TS, Tailwind v4, App Router, ESLint) into temp dir, merge to root (keep our README/.gitignore)
- [x] 3. shadcn/ui init (radix base, RTL for Arabic, no components pulled)
- [x] 4. Install Prisma 7 + client, tsx, Vitest + jsdom, Playwright (chromium)
- [x] 5. prisma/schema.prisma (datasource + generator + AppConfig placeholder), prisma/seed.ts (runnable), prisma.config.ts (Prisma 7 connection)
- [x] 6. vitest.config.ts + tests/smoke.test.ts; playwright.config.ts + e2e/home.spec.ts
- [x] 7. package.json scripts: typecheck, lint, test, test:e2e, build, verify, prisma:generate, db:seed
- [x] 8. prisma generate runs clean
- [x] 9. git init + .gitignore hygiene (.env confirmed ignored); no commit (awaiting user)
- [x] 10. GATE: `npm run verify` green; `npm run test:e2e` green
- [x] 11. progress.md entry; Phase 0 checked off in tasks.md; PHASE-COMPLETE emitted
