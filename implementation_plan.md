# Implementation Plan — Phase 8: Admin module & hardening (final)

**Goal:** Consolidate the admin module (CRUD for the lookups added piecemeal), add audit + access-grants review screens, and document the deferred infra (SSO, Azure STT, backups, subdomains, AI residency).

**Mode:** Antigravity C, delegated. Build + gate + review + commit → PHASE-COMPLETE.

**Verify criterion (tasks.md):** each admin section does CRUD and writes AuditLog; adding a tag category, a status stage, or an expertise needs no code change.

## Access (new helpers in lib/access/can.ts)
- `canManageEntities` = SUPER_ADMIN.
- `canManageUsers` = SUPER_ADMIN | ENTITY_ADMIN (ENTITY_ADMIN scoped to own entity, enforced server-side).
- `canViewAudit` = SUPER_ADMIN | ENTITY_ADMIN (ENTITY_ADMIN sees own entity's rows).
- `canViewGrants` = SUPER_ADMIN. (Reuse `canManageTaxonomies` for expertise + statuses.)

## Buildable
- `[NEW] lib/admin/queries.ts` — listEntitiesFull, listUsers, listRolesWithCounts, listExpertise, listMappingStatuses, listGrants, listAudit(filters).
- `[NEW] lib/admin/entities.ts` — createEntity / updateEntity (name, slug, primaryColor, status). SUPER_ADMIN. Audited.
- `[NEW] lib/admin/users.ts` — createUser (bcrypt hash, entity+role) / updateUser (role, status, entity). Audited. ENTITY_ADMIN scoped to own entity.
- `[NEW] lib/admin/expertise.ts` — createExpertise / renameExpertise. canManageTaxonomies. Audited.
- `[NEW] lib/admin/statuses.ts` — createMappingStatus / updateMappingStatus (name, order, isTerminal, isActive). canManageTaxonomies. Audited.
- Pages under `app/(app)/admin/`: entities, users, roles (read-only + counts), expertise, statuses, grants (read-only review), audit (filterable review), settings (exists). Update admin layout nav to real links (gated per role).

## Documented / stubbed (need external systems)
- `[NEW] docs/deployment-hardening.md` — SSO (Entra ID) slot-in steps, Azure AI Speech STT swap, backups & audit retention, wildcard subdomain + TLS, and pinning AI inference location for data residency.
- `[MODIFY] lib/auth/config.ts` — a documented Entra ID provider slot (commented/env-gated), proving the abstraction is ready. Not activated.
- Voice engine's Azure swap already documented (Phase 2); cross-reference.

## Tests
- **Vitest:** new access helpers; a pure audit-filter builder if added.
- **Playwright e2e (`admin.spec.ts`, as super):** create a succession **status stage** and an **expertise** (proves "no code change" lookups) and see them appear; provision a **user** and see it listed; the **audit log** screen shows recent entries (incl. one just created). This is the phase's verify criterion.

## Execution order → task.md
1. can.ts helpers + units → 2. admin queries → 3. entities/users/expertise/statuses actions → 4. pages + nav → 5. deployment-hardening doc + Entra slot → 6. e2e → 7. GATE verify + test:e2e → 8. reviewer → 9. bookkeeping → PHASE-COMPLETE: Phase 8.

## Notes
- No schema migration needed (all models exist). Roles editing = read-only display (baseline permissions are seeded JSON); full role-permission editing is out of scope for v1.
- Every admin mutation writes an AuditLog row.
