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
