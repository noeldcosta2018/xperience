# Decisions

Resolved answers to the open questions, plus design choices for the build.
**This file overrides `docs/` wherever they conflict.** The loop must treat it as higher priority than the spec docs.

---

## Resolved open questions

1. **Succession status stages.** Not a hardcoded enum. A `MappingStatus` lookup table, managed in the admin module (create, rename, reorder, retire). `PositionMapping.statusId` is an FK to it. Seed a default set (Shortlisted, Nominated, Under Review, Confirmed, Declined, Not Selected) but everything is editable without a migration.

2. **Baseline directory visibility — field gating is OFF in v1.** Every authenticated user reads the full profile, including primaryEmail, phone, primaryContact, and notes. Do not build field-level read gating now. Keep the sensitive-field markers in the schema so gating can be switched on later from the admin module without a migration. Add an admin config flag `fieldGatingEnabled` (default false) as the future on switch.
   - This overrides `access-control.md` ("sensitive fields gated by default") and the requirement-5 "only sees limited contact information" example. That behaviour is deferred to the admin module.
   - Caution to confirm with the client: this means any authenticated user sees contact details. Acceptable for the internal rollout, but flag it.

3. **Position visibility — shared.** Positions are visible to all entities. No per-entity scoping on the positions list.

4. **Expertise — controlled taxonomy.** Add an `Expertise` table and a `PersonExpertise` join (Option A in data-model.md). The taxonomy is managed in the admin module. Search filters expertise from this list, not free text.

5. **Who registers positions.** `ENTITY_ADMIN` and `SUPER_ADMIN` only. Editors cannot.

---

## Design choices

- **Auth.** Email/password via Auth.js Credentials provider for v1. Put the provider behind a thin abstraction so SSO (Microsoft Entra ID) can be added later as another Auth.js provider without reworking sessions. User accounts, entity assignment, and role assignment are managed in the admin module.

- **Access model in v1.** Role baseline + per-profile `AccessGrant` (entity-level) + ownership defaults (owner gets full edit, others get baseline). Read is open to all authenticated users (gating off). So `AccessGrant` and ownership control **edit/full**, not read. Still build the `AccessGrant` table and ownership now.

- **Database.** Supabase (managed Postgres). Use **Prisma** as the ORM and **Auth.js** for auth. Do not use the Supabase client or Supabase Auth, so the app stays portable to Azure Postgres later. Import files can use Supabase Storage (S3-compatible) or local disk in dev.

- **Hosting.** Local dev now. Keep it deployment-agnostic so it can move to Azure (App Service or Container Apps) later. Wildcard subdomain + TLS is deferred to the hardening phase.

- **Admin module is central and larger than first scoped.** It manages: entities, users, roles, tag categories + tags, the expertise taxonomy, succession status stages, access grants, the `fieldGatingEnabled` flag, and (placeholder) auth-method/SSO config. Build the minimal admin CRUD for a lookup when the phase that needs it arrives; consolidate and polish the admin UI in the final phase.

- **Models.** Opus for planning and for the access-control phase. A cheaper model (Sonnet) for the implementation grind. Supervised, with a human gate at each phase boundary.

---

## Added requirements (after the original six)

7. **Speech to text (voice input).** Required.
   - Used for voice search in the directory and dictation into long-text fields (bio, notes, interaction descriptions).
   - Build one reusable VoiceInput component (mic button) used in both places, behind a thin engine interface so the backend swaps cleanly.
   - Engine: browser Web Speech API for local dev only. For production on government-sensitive data, use Azure AI Speech so audio stays in the QF Azure tenant and region. Do not ship the browser cloud STT to production.
   - Languages: English and Arabic. CONFIRM the Arabic locale and the production engine.

8. **AI-assisted matching of people to positions.**
   - The system suggests and ranks candidates from the directory for a position, from the position's criteria, type, required expertise, region, and tags, against each candidate's expertise, affiliations, QF interactions, and bio.
   - Approach that fits the stack: enable pgvector in Supabase. Embed candidate profiles and the position criteria, retrieve the top candidates by similarity, then have Claude re-rank that shortlist and write a one-line rationale per candidate. The LLM runs only on the top-N to control cost.
   - Human in the loop. AI only suggests, ranked, with a reason. A person still creates the PositionMapping. No automatic shortlisting or nomination.
   - Fairness: by default exclude demographic and protected attributes (gender, demographic-category tags) from the ranking signal. Match on expertise, experience, and QF involvement, not identity. Any diversity consideration is a separate, explicit, declared step, never baked into the score.
   - Auditable: log each suggestion run, the criteria used, and the ranked output to AuditLog, so a shortlist can be explained later.
   - CONFIRM: where AI inference runs (Anthropic API, AWS Bedrock, or Azure), given data residency, and confirm the exclude-protected-attributes default.

---

## Still unconfirmed
- The exact public-vs-sensitive field split is moot for v1 (gating off) but keep the markers so it's ready.
- "antigravity skill" scaffolding is unknown here; if it scaffolds the repo, reconcile Phase 0 against it.

---

## Entity re-architecture (2026-07-07) — client-directed

The client reframed the core tenancy model. These decisions **override** the earlier
"external organizations do not log in" model (CLAUDE.md / Reading B) and parts of resolved
questions #2 and #3 above. Recorded here because this file is higher priority than docs.

1. **Organization and Entity are the same concept.** An organization is an entity: a
   consumer that can request experts. Every organization is an entity, not just WISE and
   QF R&D. `QFEntity` gains `organizationId` (unique, 1:1 to the Organization it represents)
   and `isMain`. Seed creates one entity per organization (79) plus the parent.
   - Overrides CLAUDE.md ("external organizations are records in the directory; they do not
     log in; they are the data, not the users").

2. **Qatar Foundation is the single main entity** (`isMain = true`) and holds the super
   admin (`super@qf.test`). All other entities are non-main.

3. **Each entity has its own login, entity admin, and users.** Interim mechanism: one
   `ENTITY_ADMIN` email/password login per entity (`admin.<slug>@qf.test / Passw0rd!`).
   **SSO (Microsoft Entra ID) is the production mechanism** and the auth layer is built for
   it; it is deferred until the client provisions an identity provider. The login-page
   "factoring" lands with SSO, so no entity picker or subdomain was built as a throwaway.

4. **Entity-scoped visibility of experts.** An expert (Person) is visible only to entities
   it is linked to via the `PersonEntity` many-to-many. SUPER_ADMIN sees all. A per-profile
   `AccessGrant` still reveals a specific expert to another entity. Organizations stay
   shared (only people are scoped). A new entity sees **nothing until an expert is linked**
   to it (via the profile Entities manager or an approved request).
   - **Overrides resolved question #2** for experts: read is no longer open to all
     authenticated users. It is entity-scoped. Field gating within a *visible* profile
     stays off.
   - Enforced in `lib/access/visibility.ts` (a raw-SQL predicate + a Prisma where + a
     per-record check) applied across: directory search, people list, featured experts, the
     person profile route (404 if hidden), org-profile affiliated people, the intelligence
     NL search, the help and assistant chatbots, candidate compare, and the admin data
     pages (users, governance, validation, data-health; audit was already scoped).

5. **Expert-request workflow.** Discovery is a **limited catalogue** (`/catalog`): all
   experts with name, region, and expertise only (no contact, bio, or history). An entity
   requests access; the request routes to Qatar Foundation (super admin) on
   `/admin/requests`; **approve links the expert to the entity** (creates `PersonEntity`,
   unlocking the full profile), decline closes it. `ExpertRequest` model
   (PENDING/APPROVED/DECLINED), every action audited.

6. **The marketplace belongs to Qatar Foundation only** (the main entity). Non-main entities
   are redirected from `/marketplace` and do not see it in the nav.
   - Refines resolved question #3: positions stay shared, but the marketplace is QF-only.

7. **Admin module hierarchy.** Super admin (QF) manages everything. An entity admin manages
   only its own entity. Global config is super-only, hidden from entity admins and guarded
   by `requireSuperAdmin`: entities, roles, the shared taxonomies (tags, expertise,
   succession statuses), integrations, settings, reports, access grants, and expert
   requests. Users, governance, validation, and data-health are scoped to the entity admin's
   own entity and its visible experts.
   - **Overrides** the earlier design choice that `canManageTaxonomies` includes ENTITY_ADMIN:
     the shared taxonomies are now super-only.

### Other product changes this session
- **Inferred skills.** Granular, scored skills per person (`InferredSkill`, confidence 0-100)
  inferred from expertise and role (`lib/intelligence/skills.ts`, 52 expertise areas mapped),
  shown on the profile with a confidence bar. Distinct from the broad Expertise taxonomy;
  crafted persona skills preserved so the NL search does not regress.
- **UI/theming (cosmetic).** Interactive cards and selected top-nav items invert to the
  theme's primary colour on hover/active. Tasks board colour-coded by status and fitted to
  the page. Insights charts animate as they scroll into view (reduced-motion respected).

## Azure (Qatar) deployment decisions (2026-07-07)

Target hosting is Microsoft Azure in **Qatar Central** for data residency. Full design in
`docs/azure-architecture-security.md` (plus a shareable Artifact). Key resolved point:

1. **Vector database: Azure AI Search** (client-directed, "the customer wants a vector
   database"). On Azure, the dedicated vector store is **Azure AI Search**, not the in-DB
   `pgvector` approach from AI-matching decision #8. PostgreSQL Flexible Server stays the
   relational **system of record**; Azure AI Search holds a hybrid (keyword + vector +
   semantic) index built from it, upserted on write.
   - **Entity-scoped access must hold in the index.** Each search document carries the
     expert's linked-entity + grant-entity IDs as a filterable field; every query applies a
     server-side **security-trimming filter** from the viewer's session, mirroring
     `lib/access/visibility.ts`. Only SUPER_ADMIN bypasses. The vector layer must not become
     a cross-entity leak.
   - Private endpoint, managed-identity data-plane auth, CMK, in region.
   - This is a **target-deployment** decision; the dev app (Supabase) is unchanged for now.
2. **AI model residency still open.** Retrieval is settled (in-region Azure AI Search). Where
   the **embedding + re-rank models** run (Azure OpenAI in region vs Anthropic via a reviewed
   path) needs client/legal sign-off. Until then, run Azure AI Search **keyword-only** so no
   profile-derived text reaches a model. Voice STT stays Azure AI Speech in region.

### Still to do on the entity model
- Live SSO once the client provides an Entra ID app registration (or a central IdP with
  per-entity mapping). Then retire or fold in the interim per-entity credential logins and
  factor the login page.
- Super-admin views that list all 82 entities (governance focal-persons table, insights
  "by entity") get long. Add search/pagination. Not broken, just unpolished.

## People/Catalogue merge + workflow engine (2026-07-07) — client-directed

1. **Catalogue merged into People.** The separate `/catalog` route is removed. `/people`
   is now the single directory: experts the viewer is entitled to see render as full,
   clickable cards; the rest render limited (name, region, expertise) with a **Request
   access** action (the old catalogue behaviour). `listPeopleUnified(viewer, q)` in
   `lib/directory/queries.ts` returns all active experts with a `visible` flag plus
   `linked`/`requested`. Entity-scoped visibility is unchanged; only the surface merged.

2. **Flexible workflow engine (up to 5 levels).** New generic engine:
   `WorkflowDefinition` (template, per-entity or shared) → `WorkflowStage` (levels 1..5,
   each typed REVIEW / TASK / APPROVAL, assignable to ROLE / USER / ENTITY_ADMIN /
   SUPER_ADMIN / INITIATOR, with SLA and an onReject behaviour RESTART / STEP_BACK /
   CANCEL) → `WorkflowInstance` → `WorkflowStep`. Engine in `lib/workflow/engine.ts`
   (start, act = approve/reject/complete/reassign/comment, resolve, escalate via dueAt,
   authorise). Admin builder at `/admin/workflows` (+ `[id]` stage builder); "My work"
   queue at `/workflows` (+ `[id]` instance ladder). Every action audited.
   - **Wired flows:** raising an expert access request starts a workflow instance
     (subject EXPERT_REQUEST); approving the final step links the expert (PersonEntity)
     and sets the request APPROVED via `onInstanceResolved`. `/admin/requests` approve/
     decline route through the current step when an instance exists, else the direct
     fallback. Tasks resolve to DONE when their workflow approves.
   - **Default seed** (`prisma/workflow-seed.ts`): a shared "Expert access approval" with a
     single SUPER_ADMIN level (behaviour matches the previous direct approval, now
     configurable) and a generic two-step review + approval example.
   - Migration `20260707120000_workflow_engine`. Gate green (typecheck, lint, 79 tests,
     build). Verified end-to-end: request -> queue -> approve -> expert linked.
