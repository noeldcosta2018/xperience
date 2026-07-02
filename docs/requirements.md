# Requirements

The six capabilities the client asked for, with their own examples kept intact. Then the clarifications we worked through. This is the functional brief. The data model and access docs turn it into structure.

---

## Context

Qatar Foundation works with a lot of external talent and organizations. Researchers, advisors, partner institutions. The knowledge about who these people are and how they relate to QF is fragmented. Different centers, different spreadsheets, different people's heads.

The organizations are a mix:

- Qatar government bodies
- Universities
- NGOs

Both the talent and the organizations can be **local or international**. A climate policy expert in Geneva sits in the same system as a local ministry contact.

The system is **internal to QF**. Each QF entity (WISE, R&D, the universities, Board Affairs, and so on) gets its own subdomain and login, but they all draw from one shared directory underneath. See `access-control.md` and `architecture.md`.

---

## 1. Central searchable directory

A searchable, centralized directory of external talent and key organizations.

> Example: A researcher looking for a climate change policy expert can search by area of expertise, region, and previous QF involvement, all in one place.

What this needs:

- One place to search both people and organizations.
- Filters: area of expertise, region (and local vs international), previous QF involvement.
- Organization type as a filter too: government body, university, NGO.
- Results that respect what the user is allowed to see.

---

## 2. Profile history

Profile-level history for individuals and entities. Past interactions, roles, areas of expertise.

> Example: A former speaker at a WISE conference who later consulted on a joint project will have both activities documented under one profile, visible to multiple QF teams.

What this needs:

- Each person and each organization has a profile that holds its full story with QF.
- Two parallel histories per person (keep them separate):
  - **Affiliation history** — career roles over time, time-boxed, pointing at organizations in the directory.
  - **QF interaction history** — QF's own touchpoints (speaker, consultant, panelist, advisor, and so on).
- Affiliations are historical. "Faculty at X University 2018–2022, now at Y." Past entries stay. Current affiliation is the open-ended one.
- Visible across teams. That visibility is the point.

---

## 3. Tagging and strategic mapping

Custom tagging and mapping of QF talents to QF's strategic goals and initiatives.

> Example: An AI researcher can be tagged under "Education Technology," "R&D," and "QF Grand Challenge 2." This lets teams filter contacts by initiative or priority theme when planning future engagement.

What this needs:

- Profiles tagged against QF goals, initiatives, and themes.
- One profile carries several tags at once.
- Tags come in types, not one flat list:
  - **Strategic initiative** — e.g. "Grand Challenge 2," "R&D"
  - **Theme** — e.g. "Education Technology," "Women in Tech," "Women Sports"
  - More types as teams need them.
- Filter the directory by tag, by initiative, by theme.
- New tags and new tag categories should be addable without a developer touching code.

---

## 4. Succession, board nominations, shortlisting

Tools for managing succession planning, board nominations, and expert shortlisting.

> Example: When a seat opens on a strategic advisory board, Board Affairs can search for candidates who have existing ties to QF and meet certain experience criteria, then shortlist and track nominations directly in the system.

How it works (clarified with client):

- Entities **register their key positions**. Board seats, leadership roles, advisory posts. A position is a record in its own right, owned by the entity that registered it.
- When the right person is found in the directory, they get **mapped** to the position. Same search and filters as the rest of the system.
- **Several candidates** can be mapped to one position. It is a shortlist, not a single pick.
- **Each mapping has a status.** The status lives on the mapping, not the person and not the position. The same person can be mapped to two positions with a different status in each.
- The position becomes a small board you can open and see the whole field. Candidate A shortlisted, B nominated, C confirmed, D not selected.
- Tracking nominations = the status moving through stages.

Status stages are not finalized. Confirm with client. See open questions in `CLAUDE.md`.

---

## 5. Controlled access and user roles

Controlled access and user roles across departments to support secure collaboration.

> Example: Strategic Partnerships may have full edit access to a partner institution's profile, while another team only sees limited contact information and past projects.

What this needs:

- Access driven by QF entity + role + per-profile grants.
- Field-level sensitivity. A team that "only sees limited contact information" still sees the profile. They just see less of it. This is gating fields, not hiding whole records.
- One entity may have full edit on a specific profile while another is view-only on the same profile.
- The data stays shared underneath. Access is what gets segmented. See `access-control.md`. This is load-bearing because the data is government-sensitive.

---

## 6. Structured import and cleaning

Structured data import and cleaning to consolidate fragmented legacy information.

> Example: Old Excel files listing past collaborators from different QF centers can be imported, cleaned, and linked to existing profiles, avoiding duplication and preserving context.

What this needs:

- Import legacy files (Excel/CSV) into a staging area.
- Map columns to fields.
- Validate and clean.
- **Dedupe against existing profiles** before committing. Match on name, contact, affiliation. Surface likely duplicates for a human to resolve.
- Link imported records to existing profiles where they match, create new ones where they do not.
- Preserve context. Do not flatten or lose the source.

The quality of this step decides how useful tagging (3) and succession (4) are. Garbage in means the rest underperforms. Treat import as a real feature, not a one-off script.

---

## The why

A shared system that protects institutional memory, improves visibility across teams, and supports smarter decisions about external engagement. Every feature serves that. When a design choice is unclear, pick the option that keeps the memory whole and visible.
