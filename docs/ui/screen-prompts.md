# QF Talent Directory — Google Stitch Prompt Pack

One file. 34 screens and states. Reference aesthetic: Qatar Airways. Deep burgundy, premium, calm, spacious. Adapted for an internal government data tool, not a booking site.

## How to use
- Stitch designs best one screen at a time.
- Paste **Block 0 (Style)** first, or prepend it to each screen prompt, so everything stays consistent.
- Suggested order: entry and core views first (they set the visual language), then forms, then the import wizard as one flow, then admin, then system states and personal screens.
- This is an internal tool. No public marketing pages.

## Open questions to confirm with the client before finalizing
- **Auth.** SSO (Microsoft / Azure AD) or email + password. Changes the login and account screens.
- **Position visibility.** Positions private to the owning entity, or visible across entities. Changes the positions screens.
- **Succession status stages.** The board uses a working default. Confirm the real stage names.
- **Expertise.** Controlled taxonomy or free entry. Changes the person form and search filters.

---

## Screen index

**Entry / auth**
0. Pre-login landing (home page)
1. Root landing + entity selector
2. Per-entity branded login

**Core views**
3. Home dashboard
4. Directory search + results
5. Person profile
6. Organization profile
7. Positions list
8. Position board
9. Admin overview / shell

**Forms**
10. Create / edit Person
11. Create / edit Organization
12. Add / edit Affiliation
13. Add / edit Interaction
14. Register / edit Position
15. Map candidate from directory

**Import wizard**
16. Upload
17. Map columns
18. Validate
19. Match and dedupe / Resolve
20. Commit summary

**Admin sub-pages**
21. Entities
22. Users
23. Roles
24. Tag categories + tags
25. Access grants
26. Audit log

**System / states**
27. Access denied + request access
28. Field-gated profile state
29. Empty states
30. 404 / error

**Account / personal**
31. Notifications
32. Account / profile settings
33. Archived / soft-deleted profile view

---

## Block 0 — Global style (paste first / prepend to every screen)

```
Design a web application UI for an internal enterprise directory used by Qatar Foundation. It is a shared directory of external talent and organizations, for government-sensitive use. The tone is premium, calm, and serious. The visual style is inspired by the Qatar Airways website: refined, elegant, spacious, with deep burgundy as the signature color.

Color:
- Primary: Oryx burgundy #660033. Top bar, primary buttons, active states, key headings.
- Deep burgundy #4A0024 for dark surfaces and the nav background.
- Secondary text: grey #666666.
- Canvas background: warm off-white #F7F5F3. Cards and panels: white #FFFFFF.
- Accent: champagne gold #B79A5B for small highlights, badges, dividers. Use sparingly.
- Borders and lines: thin, light grey #E5E1DC.

Typography:
- Clean modern sans throughout, similar in feel to Qatar Airways' Jotia. Use Plus Jakarta Sans or Inter as a substitute.
- Large, light-weight headings with generous letter spacing. Comfortable, readable body text.
- Lay out for English now, but keep it clean enough to mirror to Arabic RTL later.

Layout and feel:
- Generous whitespace. Airy. Premium spacing, not dense.
- Soft, subtle shadows. Restrained rounded corners, around 8 to 10px.
- Thin elegant dividers. Calm, not flashy.
- This is a working data tool. Keep imagery minimal and functional. No large hero photography.

Global components:
- Top navigation bar in deep burgundy. Left: QF entity logo and entity name. A global search. Right: user avatar, entity badge, role label.
- Primary buttons in burgundy. Secondary buttons outlined.
- Status pills in muted tones.
- Cards with soft shadow on the off-white canvas.
```

---

# Entry / auth

## 0 — Pre-login landing (home page)

```
A pre-login landing page for the QF Talent Directory. This is the home page, the first screen at the domain before a user signs in. Internal government tool, so this is a dignified welcome page, not a public marketing site. No public sub-pages, no stock travel photography.

Full-bleed deep burgundy background with a very faint geometric oryx-style pattern. Centered, generous whitespace.

- The Qatar Foundation Talent Directory wordmark near the top.
- A short headline: "One directory for the people and organizations Qatar Foundation works with."
- A supporting line: "Searchable talent and partners, full relationship history, secure access across teams."
- A primary "Sign in" button in white or champagne gold on the burgundy, routing to the entity selector or QF account sign-in.
- A thin row of three restrained value points with small line icons: Searchable directory, Profile history, Controlled access. One short label each, no paragraphs.
- A quiet footer: Qatar Foundation, internal use only, and a small "Need access? Contact your administrator" line.

Premium, calm, confident. Champagne gold #B79A5B used sparingly for the accents. Plus Jakarta Sans.
```

Note: this sits in front of the entity selector. After "Sign in," the user lands on the entity selector (screen 1) or, if on a known subdomain, straight on the branded login (screen 2). If you want a single front door, the landing and the entity selector can be merged into one screen.

## 1 — Root landing + entity selector

```
A landing screen shown when someone reaches the root domain with no entity subdomain. Internal system, authorized users only.

Centered card on a deep burgundy background with a faint geometric pattern. Qatar Foundation Talent Directory title. A short line: "Select your entity to continue." A dropdown or a list of entity buttons (WISE, QF R&D, the universities, Board Affairs). Selecting one routes to that entity's branded login. A small note: internal use only.

Premium, minimal, calm. Plus Jakarta Sans.
```

Note: if QF uses SSO, replace the form with a single "Sign in with your QF account" button.

## 2 — Per-entity branded login

```
A login screen for the QF Talent Directory, branded for one QF entity. Split layout.

Left side: a deep burgundy panel. The entity logo (for example WISE), the entity name, and a short line "Qatar Foundation Talent Directory". A very faint geometric or oryx pattern in the burgundy, subtle, almost not there.

Right side: a white panel with the sign-in form. Email field, password field, a burgundy "Sign in" button, a "Forgot password" link. A small note at the bottom: internal system, authorized users only.

Premium, minimal, calm. Generous spacing. Plus Jakarta Sans.
```

---

# Core views

## 3 — Home dashboard

```
A home dashboard, shown after login. Use the deep burgundy top navigation defined in the style.

Below the nav: a welcome line with the user's name and their entity.

A large central search bar as the main call to action. Placeholder: "Search people and organizations by name, expertise, region...".

Under the search, a row of four quick stat cards: total people, total organizations, open positions, recent imports.

Then two columns.
- Left column: "Recently updated profiles" as a clean list. Each row: avatar or org icon, name, a type badge, and the current affiliation line.
- Right column: "Positions I'm watching". Each row: position title, owning entity, candidate count, status pill.

A "Quick actions" area: Add person, Add organization, Register position, Start import. Show these by permission.

Calm, spacious, burgundy accents, soft shadows.
```

## 4 — Directory search + results

```
A directory search and results screen. One combined search across both people and organizations.

Top: the search bar with the current query. A segmented control: All / People / Organizations.

Left sidebar filter panel:
- Expertise (multi-select)
- Region, with a Local / International toggle
- Organization type: Government body / University / NGO
- Tags, grouped by category (Strategic Initiative, Theme)
- Previous QF involvement (has interactions, interaction type)
- Current affiliation

Active filters shown as removable chips above the results. Result count and a sort control on the top right.

Results as a list of cards. Each card: avatar or org icon, name, honorific, a type badge (Person / Government body / University / NGO), location with a Local or International marker, top expertise areas, a few tag chips, and the current affiliation line. Person cards and organization cards are visually distinct but consistent.

Some cards show limited info because access is restricted. Keep that subtle.

Premium, clean, lots of row spacing.
```

## 5 — Person profile

```
A person profile page. This is a key screen.

Header band: large name with honorific. Location with a Local or International marker, country, region. A row of expertise tags and theme tags as chips. Primary action buttons: Edit, Add interaction, Map to position (shown by permission). A small "last updated by" line.

Contact card with sensitive fields (email, phone). These are GATED. If the user lacks access, show them locked with a small lock icon and a "Request access" link, while the rest of the profile stays fully visible. Make the gating clear but calm, not alarming.

Body: two clearly separated histories. Never merge them. Give each its own header and its own visual treatment.

1. Affiliation history — career roles over time. Each entry: organization name (linked), role, date range, and a "Current" marker on the open-ended one. Newest first.

2. QF interaction history — QF's own touchpoints. Each entry: interaction type (Speaker, Consultant, Panelist, Advisor...), a short title, the QF entity that engaged, and the date. A different visual style from the affiliations so the two are never confused.

Premium, calm, burgundy and gold accents, generous spacing.
```

## 6 — Organization profile

```
An organization profile page.

Header: organization name, a type badge (Government body / University / NGO), a Local or International marker, country, region, website link. Tag chips. Edit button by permission. A "primary contact" field that is gated with the same lock treatment used on person profiles.

Body sections:
- Description.
- Affiliated people: everyone ever affiliated with this organization, past and present. Each row: person name (linked), their role here, date range, and a "Current" marker for active ones. Past affiliations are shown, not hidden. This is the institutional memory.
- QF interactions with this organization.
- Metadata.

Premium, clean, spacious.
```

## 7 — Positions list

```
A succession positions list, for the user's entity. Title: "Registered positions".

A card grid or table of positions. Each item: position title, type (Board seat / Leadership / Advisory), owning entity, a status pill (Open / Watching / Filled / Closed), and a candidate count.

Filters by type and status. A "Register position" button top right, shown by permission.

Calm, serious, burgundy.
```

## 8 — Position board

```
A position detail board.

Top: the position. Title, type, owning entity, description, experience criteria, and a status pill.

Below: a board view of mapped candidates, kanban style. Columns by mapping status: Shortlisted, Nominated, Under Review, Confirmed. A separate muted area for Declined and Not Selected.

Each candidate card: person name, current affiliation, top expertise, a couple of tags, and the status. Cards look draggable between columns.

A "Map candidate from directory" button. The status lives on the mapping, so the same person can sit in another position at a different stage.

Premium board, burgundy column headers, calm spacing.
```

## 9 — Admin overview / shell

```
An admin screen shell. A left nav of admin sections: Entities, Users, Roles, Tag categories, Access grants, Audit log. The main panel shows the selected section. Serious, clean, burgundy. The individual sections are detailed in their own prompts below.
```

---

# Forms

## 10 — Create / edit Person

```
A form to create or edit a person profile.

Top: a clear title ("New person" or "Edit person") and Save / Cancel buttons. Save in burgundy.

Sections, each in its own card:
- Identity: full name, honorific (Dr, Prof), gender (optional, small note that demographic grouping is done with tags).
- Location: Local / International toggle, country, region.
- Contact: email, phone. Mark these as sensitive with a small lock-style note that access is gated.
- Bio: a text area.
- Expertise: multi-select from a controlled list.
- Tags: add tags grouped by category (Strategic Initiative, Theme).

Clean, spacious, calm. Burgundy primary button. Inline validation on required fields.
```

## 11 — Create / edit Organization

```
A form to create or edit an organization.

Title and Save / Cancel at top. Save in burgundy.

Sections:
- Basics: name, type (Government body / University / NGO), Local / International toggle, country, region, website.
- Primary contact: marked sensitive, gated.
- Description: text area.
- Tags: grouped by category.

Spacious, clean. Burgundy primary button.
```

## 12 — Add / edit Affiliation (modal)

```
A modal dialog to add or edit an affiliation for a person. Career history.

Fields: organization (searchable picker that links to an existing organization in the directory), role, start date, end date (leave empty to mark as current), notes. A clear hint: "Leave end date empty if this is their current role."

Save and Cancel. Burgundy save button. Calm, compact, clean.
```

## 13 — Add / edit Interaction (modal)

```
A modal dialog to add a QF interaction for a person or organization. This is QF's own touchpoint log, separate from affiliations.

Fields: interaction type (Speaker, Consultant, Panelist, Advisor, Grantee, Partner, Other), title, the QF entity that engaged, start date, end date (optional, for ranges), description, optional link to initiatives or themes.

Save and Cancel. Burgundy save. Compact, clean. Visually distinct from the affiliation modal so the two are never confused.
```

## 14 — Register / edit Position

```
A form to register or edit a succession position, owned by the user's entity.

Title and Save / Cancel at top.

Fields: position title, type (Board seat / Leadership / Advisory / Other), description, experience criteria (text area), status (Open / Watching / Filled / Closed).

Serious, clean, spacious. Burgundy primary button.
```

## 15 — Map candidate from directory

```
A focused search panel for mapping a candidate to a position. Opens from a position board.

Top: the position title for context. Below: the same directory search and filters as the main directory (expertise, region, tags, current affiliation), but scoped to people only.

Results as compact rows: name, current affiliation, top expertise, tags. Each row has a "Map to position" action. Already-mapped people are marked so they are not added twice.

Clean, fast, calm.
```

---

# Import wizard

## 16 — Upload

```
Step 1 of the import wizard: Upload. Burgundy step indicator across the top (Upload, Map columns, Validate, Match and dedupe, Resolve, Commit), Upload active.

A large drop zone for an Excel or CSV file. A field for "Source" (which QF center the file came from). A note: nothing touches live data until you commit. After a file is selected, show the file name, row count, and a Continue button.

Clean, careful, spacious.
```

## 17 — Map columns

```
Step 2: Map columns. Step indicator with Map columns active.

A two-column mapping table. Left: the spreadsheet's detected columns with a small preview of sample values. Right: a dropdown to map each to a system field (full name, email, organization, role, country, and so on). Unmapped columns clearly marked. A Save mapping and Continue button.

Data-focused, clean.
```

## 18 — Validate

```
Step 3: Validate. Step indicator with Validate active.

A summary banner: X rows valid, Y rows with issues. Below, a table of rows flagged with problems (missing required field, bad format), each with the specific issue called out. Options to fix inline or skip. A Continue button, enabled once issues are reviewed.

Careful, clear, calm.
```

## 19 — Match and dedupe / Resolve

```
The Match and dedupe / Resolve step. Step indicator with Resolve active.

A table of imported rows. Each row shows the raw imported data and a likely matching existing profile with a confidence score, for example "92% match". Likely duplicates are flagged.

Per row, a choice: Link to existing, Create new, or Skip.

A summary bar at the top: X matched, Y new, Z duplicates to resolve. Nothing commits until reviewed. The raw source data is preserved and can be expanded per row.

Clean, careful, data-focused. Burgundy step indicator.
```

## 20 — Commit summary

```
Final step: Commit. Step indicator with Commit active.

A summary card: X rows will link to existing profiles, Y will create new profiles, Z skipped. A note that raw source data is preserved on every row. A clear "Commit import" button in burgundy and a Back option. After commit, a success state confirming what landed, with a link to view the imported profiles.

Reassuring, clean.
```

---

# Admin sub-pages

## 21 — Entities

```
Admin: Entities (super admin only). A table of QF entities: name, subdomain slug, status, user count, branding (logo, primary color). An "Add entity" button and edit actions. Clean, serious.
```

## 22 — Users

```
Admin: Users. Left admin nav with Users active.

A table of users in the entity: name, email, role, status (Active / Suspended), last login. An "Add user" button. Row actions: edit, change role, suspend. Filter by role and status.

Serious, clean, burgundy.
```

## 23 — Roles

```
Admin: Roles. Left admin nav with Roles active.

A list of roles (Super admin, Entity admin, Editor, Contributor, Viewer) with a short description of each and the count of users assigned. Selecting a role shows its baseline permissions as a readable checklist. Clean, structured.
```

## 24 — Tag categories + tags

```
Admin: Tag categories and tags. Left admin nav with Tag categories active.

A list of tag categories (Strategic Initiative, Theme, Demographic) with their tags listed under each. "Add category" and "Add tag" buttons. These are data-managed, not hardcoded. Edit and archive actions per tag. Clean, structured, burgundy accents.
```

## 25 — Access grants

```
Admin: Access grants. Left admin nav with Access grants active.

A table of access grants: subject (entity or user), resource (person or organization), and level (View / Edit / Full), plus who granted it and when. A "New grant" button. Filter by subject, resource type, level. Clean, precise.
```

## 26 — Audit log

```
Admin: Audit log. A read-only table of every mutation. Columns: timestamp, user, entity, action (Create / Update / Delete / Grant / Import / Map / Status change), resource type, resource. A row expands to show before and after values. Filters by user, action, date range, resource type.

Dense but readable. This is the government-data trail. Calm, precise, burgundy header.
```

---

# System / states

## 27 — Access denied + request access

```
An access-denied state shown when a user opens a profile or field they cannot view.

Two versions in one screen.
- Whole-resource denial: a calm centered panel. A lock icon, a short line "You don't have access to this profile," and a "Request access" button. Not alarming.
- Field-level gating, shown in context on a profile: the profile is fully visible, but the sensitive contact fields (email, phone) are shown as locked rows with a lock icon and a "Request access" link. The rest of the profile stays readable.

Make the difference clear: gated fields hide a few details, they do not hide the whole record. Calm, premium, burgundy accents.
```

## 28 — Field-gated profile state

```
A person profile shown to a user with limited access. The full profile is visible: name, location, expertise, tags, affiliation history, and QF interaction history all readable. Only the sensitive contact fields (email, phone) are locked, shown as rows with a lock icon and a "Request access" link. This demonstrates that limited access means fewer fields, not a hidden record. Calm, premium.
```

## 29 — Empty states

```
A set of empty states, calm and on-brand.

- Directory zero results: a centered light panel, "No matches," a short suggestion to adjust filters, and a "Clear filters" button.
- Empty profile: a person profile with no affiliations or interactions yet, showing two empty timeline sections with "Add affiliation" and "Add interaction" prompts.
- Empty position board: a position with no candidates yet, with a "Map candidate from directory" prompt.

Spacious, gentle, never harsh. Burgundy buttons.
```

## 30 — 404 / error

```
A 404 and a generic error state. Centered, minimal. Deep burgundy accent. A short calm message, a "Back to home" button. Internal-tool restraint, no playful copy.
```

---

# Account / personal

## 31 — Notifications

```
A notifications screen for the QF Talent Directory. Use the deep burgundy top nav from the style.

A list of notifications, newest first, grouped by Today / Earlier. Each item: a small type icon, a short line of text, the related entity or profile, and a timestamp. Unread items have a subtle burgundy left marker.

Notification types to show: access request received ("Editor at WISE requested access to a profile"), access granted, a profile you follow was updated, a candidate's mapping status changed, an import finished, you were assigned a role.

Top right: a "Mark all read" action and a filter (All / Unread / Access requests / Imports). Clicking an item routes to the relevant screen.

Calm, clean, restrained. This is a work tool, not a social feed.
```

## 32 — Account / profile settings

```
An account settings screen for the logged-in user.

Left side: a settings nav (Profile, Notifications, Security). Right side: the active panel.

Profile panel: name, email (read-only if managed by SSO), the user's home QF entity (read-only), and their role (read-only, shown as a labeled pill with a note that only an admin can change it). An avatar.

Notifications panel: simple toggles for which notification types to receive (access requests, profile updates, mapping status changes, import results), and email vs in-app.

Security panel: if password auth, a change-password form. If SSO, a note that sign-in is managed by the QF account, with no password to change here.

Spacious, calm, burgundy primary buttons. Make clear which fields the user can edit and which are controlled by an admin.
```

## 33 — Archived / soft-deleted profile view

```
An archived profile view. A person or organization that has been soft-deleted. The record is never hard-deleted, so it stays viewable for institutional memory.

The full profile is shown but visually muted: a clear "Archived" banner at the top in a calm muted tone, with the date archived and who archived it. All history (affiliations, interactions) remains visible and readable. Edit actions are disabled. A "Restore" button is shown to users with permission.

The point is that the memory is preserved, not erased. Read-only, calm, slightly desaturated compared to an active profile, but still complete.
```

---

## Tuning notes for Stitch
- Too "airline marketing"? Add: "data tool, dense profile content, no hero imagery."
- Burgundy too heavy? Tell it: burgundy for nav and primary actions only, white cards everywhere else.
- The two person timelines are the easiest thing to get wrong. If Stitch merges them, regenerate with: "two completely separate sections, different styling, never combined into one feed."
- Field gating is load-bearing. If it disappears, add: "show locked sensitive fields with a lock icon while the rest of the profile stays visible."

## Not included on purpose
- Public marketing pages, careers, news, public footer. Internal tool, no public site.
- A separate logout screen. Logout returns to the entity login.
