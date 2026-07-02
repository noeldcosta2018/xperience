# Implementation Plan — Phase 4: Tags & Strategic Mapping

**Goal:** Admin-managed tag categories + tags (no hardcoded lists), assign multiple tags to a profile, filter the directory by tag and by category, and an optional interaction→initiative-tag link. This is the first **admin module** surface.

**Mode:** Antigravity C. Halt for approval before execution.

**Verify criterion (tasks.md):** one profile carries three tags across categories at once; the directory filters by each.

---

## What's already done (Phase 3)
The directory already renders tag checkboxes grouped by category and filters by `tagId`. Phase 4 adds the **admin CRUD**, **tag assignment UI on profiles**, a **by-category** filter, and the optional interaction link.

## Access (from access-control.md roles table)
- **Manage tag categories/tags (admin):** SUPER_ADMIN (see Q1).
- **Assign tags to profiles:** CONTRIBUTOR and up ("Add interactions and tags"). New `canAssignTags(role)` and `canManageTaxonomies(role)` in `lib/access/can.ts` (unit-tested).

## 1. Migration — archive flags
- Add `archived Boolean @default(false)` to `Tag` and `TagCategory` (Stitch shows archive, not delete; tags are metadata but assignments must not orphan). Normal Prisma migration (no raw SQL). Pickers/filters hide archived; assigned rows keep working.

## 2. Admin module shell + tag admin
- `[NEW] app/(app)/admin/layout.tsx` — admin nav (Tag categories now; Entities/Users/Roles/Grants/Audit as disabled placeholders for Phase 8). Redirects non-admins.
- `[NEW] app/(app)/admin/tags/page.tsx` — categories with their tags; forms to add category, add tag (under a category), rename, archive/restore.
- `[NEW] lib/admin/tags.ts` — server actions: `createTagCategory`, `renameTagCategory`, `archiveTagCategory`/restore, `createTag`, `renameTag`, `archiveTag`/restore. Each `canManageTaxonomies` + `writeAudit`.

## 3. Tag assignment on profiles
- `[NEW] lib/directory/tags.ts` — `assignTag({subjectType, subjectId, tagId})`, `unassignTag(assignmentId)`. `canAssignTags` + `writeAudit` (action GRANT? no — CREATE/DELETE on TagAssignment). Revalidate the profile.
- `[NEW] components/directory/TagManager.tsx` (client) — shows assigned tags (removable chips) + an add-picker of non-archived tags grouped by category. Wired into Person and Organization profile pages.
- `[MODIFY] lib/directory/queries.ts` — `getPerson`/`getOrganization` also load assigned tags (TagAssignment→Tag→category) for the profile; add `listTagsGroupedActive()` for pickers (exclude archived).
- Render an assigned-tags section on both profiles (replaces the current empty tag display).

## 4. Directory: filter by category
- `[MODIFY] lib/search/params.ts` — add `categoryIds: string[]` (param `category`), parse + serialize (unit-tested).
- `[MODIFY] lib/search/query.ts` — category filter = EXISTS a TagAssignment whose tag's `categoryId` ∈ categoryIds (people & orgs).
- `[MODIFY] components/search/SearchControls.tsx` — a "whole category" checkbox per category alongside the per-tag checkboxes.

## 5. Optional — interaction → initiative tag (see Q2)
- `[MODIFY] components/directory/InteractionForm.tsx` — multi-select of "Strategic Initiative" tags; store ids in `Interaction.relatedTagIds`.
- `[MODIFY] lib/directory/actions.ts addInteraction` — persist `relatedTagIds`; show them on the interaction row.

## 6. Tests — the Phase-4 gate
- **Vitest units:** `canManageTaxonomies`/`canAssignTags`; extended `parseSearchParams` with `categoryIds`; a pure `groupTagsByCategory` helper if added.
- **Playwright e2e (as super):** in `/admin/tags` create a new category + a tag (proves admin CRUD, no hardcoded list). Create a person; assign **three tags across different categories**; the profile shows all three. In `/directory`, filter by each of the three tags (and by a category) → the person is found; filter by an unrelated tag → excluded. (Proves the verify criterion.)

## Files summary
`[NEW]` migration, app/(app)/admin/{layout,tags/page}.tsx, lib/admin/tags.ts, lib/directory/tags.ts, components/directory/TagManager.tsx, tests updates, e2e/tags.spec.ts.
`[MODIFY]` prisma/schema.prisma, lib/access/can.ts, lib/directory/queries.ts, lib/search/{params,query}.ts, components/search/SearchControls.tsx, app/(app)/people/[id]/page.tsx, app/(app)/organizations/[id]/page.tsx, components/app/TopNav.tsx (Admin link for admins), components/directory/InteractionForm.tsx + actions (if Q2 = now).

## Execution order → task.md
1. Migration (archive flags) → apply + generate → 2. can.ts helpers + units → 3. tag admin actions + admin shell + /admin/tags → 4. tag assignment actions + TagManager + profile wiring → 5. category filter (params/query/UI) + units → 6. (optional) interaction→tag → 7. e2e → 8. GATE verify + test:e2e → 9. reviewer → 10. bookkeeping → `PHASE-COMPLETE: Phase 4`.

---

## Questions to confirm before I build

**Q1 — Who manages tag categories/tags?** The roles table assigns tag-category management to SUPER_ADMIN. Recommend **SUPER_ADMIN only** for now (ENTITY_ADMIN gets the broader admin surface in Phase 8). OK, or should ENTITY_ADMIN also manage tags?

**Q2 — Build the optional interaction→initiative-tag link now, or defer?** It's marked optional in the roadmap. Recommend **building it now** (schema already has `relatedTagIds`, small addition). Or defer to keep this phase tight.
