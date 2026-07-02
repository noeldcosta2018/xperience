# Architecture

Stack, how the per-entity subdomains work, search, and the import pipeline. Recommendations, not law. Swap parts if you have a reason.

---

## Stack

- **Next.js** (App Router), TypeScript
- **PostgreSQL** + Prisma
- **Auth.js (NextAuth)** for auth, with subdomain-based tenant resolution
- **Tailwind** + shadcn/ui
- **Postgres full-text search** to start
- Object storage for import files (local in dev, S3-compatible in prod)

Why Postgres. The data is deeply relational. Time-boxed affiliations, polymorphic interactions, role-based access, position mappings. A relational database fits. Do not reach for a document store here.

---

## Multi-entity by subdomain

Reading B. One shared system, many front doors.

Each QF entity has a subdomain. `wise.qftalent.qa`, `rnd.qftalent.qa`, and so on. The pattern:

1. A request comes in on a subdomain.
2. **Middleware** reads the subdomain, looks up the QFEntity by slug, and attaches the entity to the request context.
3. Auth runs against that context. The login page is branded for that entity.
4. The session carries qfEntityId. That feeds access control.

Key point. The subdomain sets **identity and access context**. It does **not** partition the directory data. All entities query the same shared tables. The directory is common. See `access-control.md`.

Sketch of the middleware idea:

```ts
// middleware.ts
export function middleware(req: NextRequest) {
  const host = req.headers.get("host") ?? "";
  const slug = host.split(".")[0]; // wise, rnd, ...
  const res = NextResponse.next();
  res.headers.set("x-qf-entity-slug", slug);
  return res;
}
```

Then resolve slug to a QFEntity server-side and load it into the session/context. Cache the slug-to-entity lookup. It rarely changes.

Branding per entity (logo, primary color) comes from the QFEntity record and themes the shell. Same app, different skin per door.

---

## App structure

A rough layout. Adjust to taste.

```
/app
  /(auth)              login, per-entity branding
  /directory           search + list (people + orgs)
  /people/[id]         person profile: details, two timelines, tags
  /organizations/[id]  org profile: details, affiliated people, history
  /positions           succession: registered positions
  /positions/[id]      position board: mapped candidates + statuses
  /import              import wizard: upload, map, validate, dedupe, commit
  /admin               entities, users, roles, tags, grants
/lib
  /db                  prisma client
  /auth                authjs config + tenant resolution
  /access              permission resolution
  /search              query building
  /import              parsing, matching, dedupe
/prisma
  schema.prisma
  /migrations
```

Server Components by default. Client Components only where you need interactivity (search filters, the import wizard, status changes on mappings).

---

## Search

Requirement 1. The central piece. Search people and organizations together, with filters.

Filters to support:

- Free text (name, bio, description)
- Expertise
- Region and local vs international
- Organization type (govt body / university / NGO)
- Tags (by category)
- Previous QF involvement (has interactions, interaction type, which QF entity engaged)
- Current affiliation (at org X right now)

Approach:

- Start with Postgres full-text (`tsvector` columns + GIN indexes) for text, plus `pg_trgm` for fuzzy name matching. Indexed filter columns for the structured filters.
- Results respect access. Apply field gating after the query. A user sees profiles at their permitted level.
- Move to a dedicated search service (Meilisearch, Typesense, Elastic) only if Postgres FTS stops scaling. Do not start there. Premature.

---

## Import pipeline

Requirement 6. Treat it as a real feature. The quality here decides how good tagging and succession turn out.

Flow:

1. **Upload.** User uploads Excel/CSV. Creates an ImportBatch. File stored. Nothing touches live data yet.
2. **Map columns.** User maps spreadsheet columns to fields. Save the mapping.
3. **Validate.** Check required fields, formats, obvious errors. Flag bad rows.
4. **Match and dedupe.** For each row, search existing profiles. Match on name, contact, affiliation. Score confidence. Flag likely duplicates.
5. **Resolve.** Human reviews flagged rows. Per row: link to existing profile, create new, or skip.
6. **Commit.** Apply resolved rows. Linked rows update existing profiles and add affiliations/interactions. New rows create profiles. Original raw data preserved on each ImportRow.

Nothing is auto-committed. A person reviews uncertainty before anything lands. Preserve context. Keep the raw source row even after commit.

---

## Things to keep straight

- The two person timelines (affiliations vs QF interactions) are separate models. Do not merge them in the UI or the schema.
- Affiliations and interactions are soft-deleted, never hard-deleted.
- Tag categories and succession status values are data, manageable by admins, not hardcoded enums.
- Every mutation writes an AuditLog row.
- The subdomain sets access context, not data partitioning.

---

## Deployment notes (later)

- Wildcard subdomain routing (`*.qftalent.qa`) so new entities do not need a deploy.
- Wildcard TLS cert for the subdomains.
- Backups and audit retention matter more than usual here. Government data.

Do not over-engineer infrastructure early. Get the model and the features working on a single deploy first.
