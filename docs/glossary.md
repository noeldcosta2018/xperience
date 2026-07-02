# Glossary

Plain definitions so everyone means the same thing. When a word in the code or the docs feels ambiguous, check here.

**QF entity** — an internal Qatar Foundation entity. WISE, QF R&D, the universities under QF, Board Affairs. These get their own subdomain and login. They are the tenants. They are the users' home, not records in the directory.

**Directory** — the shared pool of people and organizations. One common dataset. Not partitioned per entity.

**Person** — external talent tracked in the directory. Local or international.

**Organization** — an external body in the directory. Government body, university, or NGO. Local or international.

**Affiliation** — a time-boxed link between a person and an organization. Career history. "Faculty at X, 2018–2022." Past ones are kept. The current one has no end date.

**Current affiliation** — the affiliation with no end date. Where a person is right now.

**Interaction** — a QF touchpoint with a person or org. Speaker, consultant, panelist, advisor, and so on. QF's own relationship log. Separate from affiliations.

**Tag** — a label on a profile. Typed by category. One profile carries several.

**Tag category** — the type of a tag. Strategic Initiative, Theme, Demographic. Admin-managed. Extensible.

**Position** — a key role a QF entity registers for succession. Board seat, leadership post, advisory role.

**Mapping (position mapping)** — a link between a position and a candidate person. Several candidates can map to one position. Carries a status.

**Mapping status** — the stage a candidate sits at for a specific position. Shortlisted, nominated, and so on. Lives on the mapping, not the person. Stages not yet finalized.

**Access grant** — a per-profile permission. Lets one entity have full edit on a profile while another is view-only on the same profile.

**Role** — a user's baseline permission level inside their entity. Super admin, entity admin, editor, contributor, viewer.

**Field gating** — hiding sensitive fields (like contact details) while still showing the rest of the profile. Not the same as hiding the whole record.

**Import batch** — one uploaded legacy file in staging. Holds rows until they are resolved and committed.

**Dedupe** — matching imported rows against existing profiles so the same person or org does not get created twice.

**Soft-delete** — marking a record deleted (setting deletedAt) without removing it. Core records are only ever soft-deleted. Institutional memory stays.

**Institutional memory** — the whole point. The shared, lasting record of who QF knows and how. Every design choice should protect it.
