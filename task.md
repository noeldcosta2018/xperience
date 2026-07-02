# Phase 1 — Execution Checklist (Foundation: model + auth + tenant) ✅

- [x] 1. Install deps: @prisma/adapter-pg, pg, @types/pg, bcryptjs, @types/bcryptjs, next-auth@beta
- [x] 2. Prisma schema — all domain models + enums + indexes (keep AppConfig)
- [x] 3. lib/db/prisma.ts — PrismaClient via @prisma/adapter-pg (pooled DATABASE_URL)
- [x] 4. `prisma migrate dev --name init` → live Supabase; migration checked in
- [x] 5. Auth.js v5: lib/auth/{config,index,credentials,callbacks,password}.ts, jwt/session callbacks, types/next-auth.d.ts, app/api/auth/[...nextauth]/route.ts
- [x] 6. proxy.ts (subdomain slug + dev override) + lib/tenant/{slug,entity}.ts
- [x] 7. lib/audit.ts — writeAudit helper (login writes an audit row)
- [x] 8. app/(auth)/login/page.tsx + app/page.tsx dashboard
- [x] 9. prisma/seed.ts — entities, 5 roles, test users, MappingStatus set, tag categories, expertise; seeded
- [x] 10. Tests: 20 Vitest units (mocked Prisma) + e2e/login.spec.ts (3 e2e)
- [x] 11. GATE: `npm run verify` + `npm run test:e2e` green
- [x] 12. Reviewer subagent PASS (2 low-severity advisories, non-blocking)
- [x] 13. progress.md + tasks.md bookkeeping; PHASE-COMPLETE: Phase 1
