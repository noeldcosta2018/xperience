# Roadmap

Phased build. Do not do everything at once. The directory and data model come first because tagging, succession, and import all sit on top of them. Search before tags. Access before going anywhere near real data.

Each phase ends with something usable.

---

## Phase 1 — Foundation

Get the spine standing.

- Prisma schema for the core entities (Person, Organization, Affiliation, Interaction, Tag, TagCategory, QFEntity, User, Role, AccessGrant). Migrations checked in.
- Auth.js set up.
- Subdomain tenant resolution. Login through an entity's door sets entity + role in the session.
- AuditLog wired so it is there from day one.
- Seed a couple of QF entities and test users.

Done when: a user can log in through an entity subdomain and the session carries the right entity and role.

---

## Phase 2 — Profiles

The data people actually care about.

- Person profile. Details, the affiliation timeline, the QF interaction timeline. Keep the two timelines visually separate.
- Organization profile. Details, plus the list of everyone ever affiliated (past and present).
- Create, edit, soft-delete for both.
- Affiliations: add, set current, close out (set end date, never delete).
- Interactions: add, edit.

Done when: you can build a full person profile with career history and QF touchpoints, and an org profile that shows its affiliated people.

---

## Phase 3 — Search

Make the directory findable.

- Combined search across people and orgs.
- Filters: text, expertise, region, local/international, org type, current affiliation.
- Postgres full-text + trigram for names.
- Results page that respects basic read access.

Done when: a researcher can find a climate policy expert by expertise, region, and QF involvement, in one place. That is requirement 1.

---

## Phase 4 — Tags and strategic mapping

- Tag categories and tags, admin-managed. No hardcoded lists.
- Assign multiple tags to a profile.
- Filter the directory by tag and category.
- Optional link from interactions to initiatives.

Done when: an AI researcher can carry "Education Technology," "R&D," and "Grand Challenge 2" at once, and teams can filter by any of them.

---

## Phase 5 — Access control

Now lock it down properly.

- Role baseline permissions enforced.
- Field-level gating on sensitive fields.
- Per-profile AccessGrants (entity-level first, user-level if needed).
- Ownership defaults.

Done when: one team has full edit on a profile while another sees only limited fields on the same profile. Requirement 5.

---

## Phase 6 — Succession

- Register positions, owned by an entity.
- Map candidates from the directory to a position. Several per position.
- Status on each mapping. Status as a manageable lookup, not a hard enum.
- Position view that shows the whole candidate field with statuses.

Confirm the status stages with the client before building the pipeline.

Done when: Board Affairs can open a seat, shortlist candidates from the directory, and move each through status. Requirement 4.

---

## Phase 7 — Import and cleaning

- Upload wizard. ImportBatch + ImportRow staging.
- Column mapping.
- Validation.
- Match and dedupe against existing profiles. Confidence scoring.
- Human resolution per row: link, create new, skip.
- Commit. Raw data preserved.

Done when: an old Excel file of past collaborators imports cleanly, dedupes against existing profiles, and links in without creating duplicates. Requirement 6.

---

## Phase 8 — Hardening

- Audit review screens.
- Backups, retention.
- Wildcard subdomain + TLS for adding entities without a deploy.
- Performance pass on search if needed.
- Access edge cases.

---

## Sequencing logic

- Model before features. Everything sits on the data model.
- Search before tags. Tags are a filter on top of search.
- Access before import. Do not load real government data until access works.
- Import last among the big features. It depends on dedupe, which depends on a populated, well-modeled directory.
