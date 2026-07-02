# CLAUDE.md

This is the project memory file. Read it at the start of every session. It holds the rules, the domain model in brief, and pointers to the detailed specs. When something here is thin, go to the `docs/` files. They are the source of truth for the details.

---

## What this is

A shared system for Qatar Foundation (QF) to track external talent and organizations. Right now that knowledge is scattered across teams, files, and people's memories. This pulls it into one directory so QF stops losing track of who it knows and what those relationships look like.

Working name: **QF Talent Directory**. Rename freely.

The end goal in one line: protect institutional memory, give teams visibility into each other's relationships, support smarter decisions about external engagement.

---

## The one rule that shapes everything

**Data is shared. Access is segmented.**

Read that twice. It is the subtle part that everything depends on.

- There is **one directory**. One set of people, organizations, affiliations, history. Shared across all QF entities. The institutional memory stays whole. WISE editing a profile is still visible to R&D, because it is the same record.
- What gets segmented is **who can see and edit what**. That is driven by which QF entity a user belongs to, their role, and per-profile grants.

So this is **not** classic data-isolation multi-tenancy where each tenant has its own walled data. The data is common. The walls are around access, not around the knowledge. Do not build it as isolated tenant silos. See `docs/access-control.md`.

---

## Who logs in (Reading B)

"Entity" means a **QF internal entity** (WISE, QF R&D, the universities under QF, Board Affairs, and so on). Not the external organizations in the directory.

Each QF entity gets its own front door. Own subdomain, own login. The login establishes two things: which QF entity the user belongs to, and their role. Those two drive access.

External organizations (ministries, universities, NGOs) are **records in the directory**. They do not log in. They are the data, not the users.

---

## The six things it has to do

These come straight from the client. Full detail in `docs/requirements.md`.

1. **Central searchable directory** of external talent and organizations. Search by expertise, region, past QF involvement. Local and international.
2. **Profile history** for people and organizations. Past interactions, roles, expertise. All under one profile, visible across teams.
3. **Tagging and strategic mapping.** Profiles tagged against QF goals and themes. One profile carries many tags at once.
4. **Succession and board nominations.** Entities register key positions. Candidates from the directory get mapped to a position. Several candidates per position. Each mapping has a status.
5. **Controlled access and user roles** across departments. See the one rule above.
6. **Structured import and cleaning** of fragmented legacy data. Import old Excel files, clean them, dedupe against existing profiles, link them in.

---

## Domain model in brief

Full spec with every field in `docs/data-model.md`. The shape:

- **Person** — external talent. Local or international. Expertise, contact, bio.
- **Organization** — type is Government Body, University, or NGO. Local or international.
- **Affiliation** — links a Person to an Organization. Time-boxed. Has a role and a date range. Past ones are kept, never deleted. The current one has no end date. A person has many affiliations over time.
- **Interaction** — QF's own touchpoints with a person or org. Spoke at WISE, consulted on a project, sat on a panel. This is QF's relationship log. Separate from affiliations. Do not mix the two.
- **Tag** — typed. Categories like Strategic Initiative, Theme, Demographic. Extensible. One profile carries several.
- **Position** — a key role an entity registers for succession.
- **PositionMapping** — links a Position to a candidate Person. Several per position. Status lives here, on the mapping, not on the person.
- **QFEntity** — the internal entity. The tenant. Owns users, branding, registered positions.
- **User**, **Role**, **AccessGrant** — the access layer.
- **ImportBatch**, **ImportRow** — the staging area for legacy data.
- **AuditLog** — who changed what, when. Government-sensitive data needs this.

### Two timelines per person, keep them separate

A person profile holds two parallel histories. They answer different questions. Never merge them.

1. **Affiliation history** — their career. Where they worked, when. Points at organizations in the directory.
2. **QF interaction history** — QF's relationship with them. Events, consultancies, panels.

When someone was "faculty at X University 2018–2022," X is itself an organization profile in the system. So a past affiliation still links the person to that org even after they leave. That is how memory holds. Open an org and you see everyone ever affiliated with it, past and present.

---

## Suggested stack

A recommendation, not a mandate. Swap if you have a reason. The data is relational and full of time-boxed links and role-based access, so a relational database is the right call.

- **Next.js** (App Router) + TypeScript
- **PostgreSQL** + Prisma
- **Auth.js (NextAuth)** with subdomain-based tenant resolution
- **Tailwind** + shadcn/ui
- Postgres full-text search to start (`tsvector` + `pg_trgm`). Move to a dedicated search service later only if needed.
- File storage for imports (local in dev, S3-compatible in prod)

Architecture detail, including how subdomains map to entities, in `docs/architecture.md`.

---

## Conventions

- TypeScript everywhere. No `any` unless there is a comment saying why.
- Prisma is the single source of schema truth. Migrations checked in.
- Server Components by default. Client Components only when interactivity needs them.
- Every mutation writes an AuditLog row. No silent edits.
- Soft-delete profiles. Never hard-delete a Person, Organization, Affiliation, or Interaction. Institutional memory is the whole point.
- Dates stored as UTC. Affiliations use date (not datetime) for start/end.
- Tag categories and status vocabularies are data, not hardcoded enums where the client may want to add values. See open questions.

---

## Build order

Do not build everything at once. The directory and data model come first because tagging, succession, and import all sit on top of them. Phased plan in `docs/roadmap.md`. Short version:

1. Data model + auth + tenant resolution
2. People and Organization profiles + affiliations
3. Search + filters
4. Tags + interaction history
5. Access control (roles + per-profile grants)
6. Succession (positions + mappings)
7. Import + cleaning + dedupe
8. Audit, polish, hardening

---

## Open questions (confirm with client before building the affected part)

These are real gaps. Do not invent answers. Flag them and ask.

- **Succession status values.** Mapping status stages are not finalized. Working default: `Shortlisted → Nominated → Under Review → Confirmed`, with `Declined` and `Not Selected` as exits. QF may have their own terms or an approval step in between. Confirm before building the succession pipeline.
- **Baseline directory visibility.** The client example says a team "only sees limited contact information." That means everyone sees a profile exists plus core info, and sensitive fields are gated. Confirm this is field-level gating, not whole-profile hiding.
- **Position visibility across entities.** Positions are owned by the registering entity. Are they visible to other entities, or private to the owner? Board Affairs may be central. Confirm.
- **Expertise as taxonomy vs free tag.** Search by expertise is core. Leaning toward a controlled expertise taxonomy separate from theme tags. Confirm with client whether expertise should be a fixed list or free entry.
- **Who can register positions and run imports.** Likely admin-level, possibly central teams only. Confirm.

---

## Pointers

- `docs/requirements.md` — the six capabilities in full, with the client's own examples
- `docs/data-model.md` — every entity, field, relationship
- `docs/access-control.md` — roles, grants, the shared-data segmented-access model
- `docs/architecture.md` — stack, multi-entity subdomains, search, import pipeline
- `docs/roadmap.md` — phased build plan
- `docs/glossary.md` — terms, so everyone means the same thing

---

## Build process (the loop)

- Build in phases per `loop/tasks.md`. One task per iteration. Supervised.
- `loop/decisions.md` records resolved decisions and OVERRIDES `docs/` on any conflict.
- Tests are the gate. No task is done without a passing, meaningful test (`npm run verify`).
- A reviewer subagent checks each task. The builder does not approve its own work.
- Stop at each phase boundary and emit `PHASE-COMPLETE: <phase>` for human review.
- Active skill: Antigravity 2.0. Plan, halt for approval, execute, verify. The verification command is `npm run verify`.
- Architecture/decisions memory = `loop/decisions.md` (read first) and `loop/progress.md` (append). Per-phase plans go in `loop/plans/`. Use `loop/tasks.md` as the one checklist; do not create a second task file.

## Resolved decisions (detail in loop/decisions.md)

- Succession statuses: admin-managed lookup, not an enum.
- Field gating: OFF in v1, admin-configurable later. Authenticated users read full profiles.
- Positions: shared across entities. Registered by ENTITY_ADMIN / SUPER_ADMIN.
- Expertise: controlled taxonomy (Expertise + PersonExpertise), admin-managed.
- Auth: email/password (Auth.js Credentials) now; built to take SSO (Entra ID) later.
- DB: Supabase Postgres via Prisma. Auth.js, not Supabase Auth. Portable to Azure.
- Voice input (speech to text): required. One reusable component; Web Speech API in dev, Azure AI Speech in prod; English + Arabic.
- AI matching: suggests and ranks candidates for a position (pgvector retrieval + Claude re-rank with a rationale). A human confirms the mapping; protected attributes excluded from the signal; every run audited.

## Preserve on compaction

When summarizing, always keep: current phase and task, acceptance criteria, files touched, test results and errors, decisions made and why.

## Completion promise

When a phase is fully done and the gate is green, output exactly: PHASE-COMPLETE: <phase name>
