# Implementation Plan — Phase 5: Access Control (load-bearing)

**Goal:** Replace the interim "editors can edit everything" checks with the real segmented model: role baseline + per-profile ownership + per-profile AccessGrant. Read stays open to all authenticated users (field gating OFF, flag added for later). Grants write audit.

**Mode:** Antigravity C, supervised closely (Opus). Halt for approval — especially the resolution model below.

**Verify criterion (tasks.md):** one team has full edit on a profile while another is view-only on the same profile; read stays open; edit respects role + grant + ownership; granting writes an audit row.

---

## The resolution model (this is the crux — please confirm, Q1/Q2)

Two independent dimensions combine for every mutation:

**A. Resource access level** — how much the user's *entity* may touch *this* profile. One of `NONE < VIEW < EDIT < FULL`:
- SUPER_ADMIN → `FULL` on everything.
- Base = `VIEW` (read is open to all authenticated users).
- Ownership: if `resource.ownerEntityId === user.entityId` → `FULL`.
- Grants: any `AccessGrant` for the user's entity (or the user directly) on this resource → its level.
- Effective = the **highest** applicable level.

**B. Role capability** — what *kind* of action the role permits, regardless of resource:
- Edit core fields / affiliations / soft-delete: EDITOR, ENTITY_ADMIN, SUPER_ADMIN.
- Add interactions / assign tags: CONTRIBUTOR and up.
- Manage grants: ENTITY_ADMIN (own-entity resources), SUPER_ADMIN.
- Manage taxonomies / admin: (already Phase 4) SUPER_ADMIN + ENTITY_ADMIN.

**A mutation is allowed iff the role permits the action AND the resource level is sufficient:**
- edit/affiliation/delete → role allows editing **AND** level ≥ `EDIT`.
- add interaction / assign tag → role allows contributing **AND** level ≥ `EDIT` (Q2).
- create grant → role can manage grants **AND** level == `FULL`.
- **read/view a profile → always** (open in v1).

Consequence (Q1): an EDITOR can only edit a profile their **entity owns** or has been **granted** on — not every profile. This is what "data shared, access segmented" means, and it flips the current interim behavior.

## 1. Schema + migration — ownership
- Add `ownerEntityId String?` to `Person` and `Organization` (+ index). Set on create to the creator's `qfEntityId`. Backfill existing rows in the migration SQL from `createdById`'s user entity.
- Add `AppConfig` seed row `fieldGatingEnabled = "false"` (the future switch; no gating logic reads it yet).

## 2. Pure policy layer (heavily unit-tested — the core of this phase)
- `[NEW] lib/access/policy.ts`:
  - `type AccessLevel = "NONE"|"VIEW"|"EDIT"|"FULL"`, order helper `atLeast(a, b)`.
  - `resolveResourceLevel(ctx, { ownerEntityId, grants })` → AccessLevel (pure).
  - `canEditProfile(roleName, level)`, `canContribute(roleName, level)`, `canManageGrants(roleName, level)` — combine role predicates (reusing `lib/access/can.ts`) with the level. Pure.
- Big unit-test matrix: super/entity-admin/editor/contributor/viewer × owned/granted-VIEW/granted-EDIT/granted-FULL/none.

## 3. Enforce in server actions
- `[NEW] lib/access/guard.ts` — server helper `getResourceLevel(ctx, resourceType, resourceId)` loads `ownerEntityId` + grants and returns the level; `assertCanEdit`/`assertCanContribute`/`assertCanManageGrants` throw `Forbidden` when denied.
- `[MODIFY] lib/directory/actions.ts` — every mutation loads the (subject) resource level and asserts via the policy instead of `canEditProfiles(role)`. Create actions set `ownerEntityId = ctx.qfEntityId` and only need the role capability.
- `[MODIFY] lib/directory/tags.ts` — assignTag/unassignTag assert `canContribute` on the subject.

## 4. Grants + management UI
- `[NEW] lib/access/actions.ts` — `createGrant(resourceType, resourceId, formData{subjectEntityId, level})`, `revokeGrant(grantId)`. Assert `canManageGrants`; write `AuditLog` with action `GRANT`. Entity-level grants only in v1 (subjectType ENTITY).
- `[NEW] components/access/AccessManager.tsx` (client) — on person & org profiles, visible only when `canManageGrants`: list current entity grants (level + revoke), form to grant an entity a level. Needs `listEntities()`.
- `[MODIFY] queries.ts` — `getPerson`/`getOrganization` also load `grants` (AccessGrant for the resource); profile pages compute `level` and gate every control (Edit/Archive/affiliation/interaction/tag/grant) through the policy.

## 5. fieldGatingEnabled (flag only)
- `[NEW] lib/admin/settings.ts` — `getFieldGatingEnabled()` (reads AppConfig), `setFieldGatingEnabled(bool)` (SUPER_ADMIN, audited).
- `[NEW] app/(app)/admin/settings/page.tsx` — a single toggle; note "read gating is off in v1; this is the future switch." No field is actually gated.

## 6. Tests — the Phase-5 gate
- **Vitest (extensive):** the `resolveResourceLevel` matrix; the three combined capability checks across roles×levels; `atLeast` ordering. These are the most important tests in the project so far.
- **Playwright e2e (`access.spec.ts`), multi-user:**
  1. WISE entity-admin creates person P (owned by WISE) → can Edit.
  2. R&D editor opens P → **reads** name (open) but **no** Edit/Archive/add controls (not owner, no grant).
  3. WISE admin grants R&D entity `EDIT` on P (AccessManager) → grant row appears.
  4. R&D editor reopens P → Edit control now present; can edit.
  This proves full-edit-for-one-team, view-only-for-another, read-open, grant-enables-edit. (Grant→audit is unit-tested on the action.)

## Files summary
`[NEW]` migration, lib/access/{policy,guard,actions}.ts, lib/admin/settings.ts, components/access/AccessManager.tsx, app/(app)/admin/settings/page.tsx, tests/policy.test.ts, e2e/access.spec.ts.
`[MODIFY]` prisma/schema.prisma, lib/directory/{actions,tags,queries}.ts, app/(app)/people/[id]/page.tsx, app/(app)/organizations/[id]/page.tsx, app/(app)/admin/layout.tsx (enable Settings + Access-related nav), prisma/seed.ts (AppConfig flag).

## Execution order → task.md
1. Migration (ownerEntityId + backfill) + AppConfig seed → 2. policy.ts + full unit matrix → 3. guard.ts → 4. enforce in actions/tags → 5. queries load grants + gate pages → 6. grants actions + AccessManager → 7. fieldGating flag + settings toggle → 8. e2e → 9. GATE verify + test:e2e → 10. reviewer → 11. bookkeeping → `PHASE-COMPLETE: Phase 5`.

## Risk notes
- This flips edit permissions app-wide; the existing Phase 2–4 e2es log in as `super@qf.test` (SUPER_ADMIN → FULL everywhere), so they keep passing. I'll confirm the whole suite stays green.
- Generated-column drift will recur on this migration; same hand-fix as Phase 4 (documented).
