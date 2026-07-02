# Access Control

This is the load-bearing part. The data is government-sensitive. Get this right.

---

## The core idea, again

**Data is shared. Access is segmented.**

One directory. Everyone draws from it. The institutional memory stays whole. What changes per user is what they can **see** and **edit**, not which data exists for them.

This is not data-isolation multi-tenancy. Do not give each QF entity its own copy of the directory. There is one directory. The entity and role decide the user's view into it.

---

## What drives access

Three inputs combine:

1. **QF entity** — which entity the user belongs to. Set at login, via the subdomain they came through.
2. **Role** — their role inside that entity. Baseline permissions.
3. **AccessGrant** — per-profile overrides. Specific grants on specific profiles.

Effective access = role baseline, then adjusted by any grants on the specific resource.

---

## Roles

A starting set. Confirm names and exact permissions with client.

| Role | Can do |
|---|---|
| SUPER_ADMIN | Everything across all entities. System admin. Manages entities, roles, tag categories, import. |
| ENTITY_ADMIN | Manages users and grants within their own entity. Registers positions. Full edit on their entity's owned profiles. |
| EDITOR | Create and edit profiles, affiliations, interactions, tags. |
| CONTRIBUTOR | Add interactions and tags. Cannot delete or change core profile fields. |
| VIEWER | Read-only, subject to field gating. |

---

## Field-level gating

This comes straight from the client example. One team has "full edit access to a partner institution's profile, while another team only sees limited contact information and past projects."

Read that carefully. The second team **still sees the profile**. They just see less of it. So this is not hide-the-whole-record. It is gate-the-sensitive-fields.

Sensitive fields (gated by default):

- Person: primaryEmail, phone, private notes
- Organization: primaryContact, private notes

Baseline for any authenticated user: they see that a profile exists, plus core public fields (name, type, location, expertise, tags, public history). Sensitive fields show only with a VIEW-or-higher grant, or if their role baseline allows it.

Confirm the exact public-vs-sensitive split with client. Open question in `CLAUDE.md`.

---

## Per-profile grants

The AccessGrant table is how one entity gets full edit on a profile while another stays view-only on the same profile.

A grant ties:

- a **subject** (an entity or a single user)
- to a **resource** (a person or org profile)
- at a **level** (VIEW / EDIT / FULL)

Resolution order when a user touches a profile:

1. Start from role baseline.
2. Apply any grant for the user's entity on that profile.
3. Apply any grant for the user directly on that profile.
4. Most specific and highest applicable level wins, unless a grant explicitly restricts.

Keep it simple to start. Role baseline plus entity-level grants will cover most cases. Add user-level grants only if the client needs that granularity.

---

## Ownership

A profile can have an owning entity (the one that created it or was assigned it). The owner gets full edit by default. Others get baseline view. Grants open up more.

This keeps the common case clean. Strategic Partnerships owns the partner institution profiles they manage. Everyone else sees them at baseline. Partnerships can grant edit to another team when needed.

---

## Login and tenant context

- A user logs in through their entity's subdomain. `wise.qftalent.qa`, `rnd.qftalent.qa`.
- The subdomain resolves to a QFEntity. That sets the tenant context for the session.
- The session carries: userId, qfEntityId, roleId.
- Every data access checks that context against the resource.

The tenant context affects access and branding. It does **not** filter the directory down to one entity's data. The directory is shared. See `architecture.md` for how the subdomain resolves.

---

## Audit

Every mutation writes an AuditLog row. Create, update, delete, grant, import, map, status change. No silent edits. Government-sensitive data needs a trail of who did what, when, and what changed.

Soft-delete only on core records. A Person, Organization, Affiliation, or Interaction is never hard-deleted. Set deletedAt. The memory stays.

---

## Build note

Build the directory and profiles first with a simple "logged-in users can read, editors can write" rule. Layer the full grant model in phase 5. Do not block early progress on the complete access matrix. But design the schema for it from the start. The AccessGrant table should exist early even if the logic comes later.
