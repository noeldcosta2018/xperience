# Data Model

Every entity, its fields, and how they link. This is the heart of the system. Build this first. Everything else sits on it.

A reminder before the detail: **the data is shared, the access is segmented.** None of the tables below are siloed per tenant. The directory is common. Segmentation happens in the access layer, not here. See `access-control.md`.

---

## The entity picture

- **Person** — external talent.
- **Organization** — government body, university, or NGO.
- **Affiliation** — Person to Organization. Time-boxed. Many per person.
- **Interaction** — QF's touchpoints with a Person or Organization.
- **Tag** + **TagAssignment** — typed tags, many-to-many.
- **Position** + **PositionMapping** — succession. Mapping carries status.
- **QFEntity** — internal QF entity (the tenant).
- **User**, **Role**, **AccessGrant** — access layer.
- **ImportBatch**, **ImportRow** — legacy import staging.
- **AuditLog** — change history.

---

## Person

External talent. Local or international.

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| fullName | string | |
| honorific | string? | Dr, Prof, etc. |
| gender | enum? | Only if needed for reporting. Demographic grouping is done with tags, not this. |
| primaryEmail | string? | Sensitive. Gated by access. |
| phone | string? | Sensitive. Gated by access. |
| locationType | enum | LOCAL / INTERNATIONAL |
| country | string? | |
| region | string? | For region search. |
| bio | text? | |
| expertiseAreas | relation | See expertise note below. |
| status | enum | ACTIVE / ARCHIVED |
| createdById | uuid | FK User |
| createdAt / updatedAt | timestamp | |
| deletedAt | timestamp? | Soft-delete only. Never hard-delete. |

Relations: many Affiliations, many Interactions, many TagAssignments, many PositionMappings.

### Expertise note

Search by expertise is core (requirement 1). Two options. Confirm with client.

- **Option A (recommended):** a controlled Expertise taxonomy. Separate from theme tags. Clean filtering, consistent values.
- **Option B:** expertise as a tag category. Simpler, but messier search.

Leaning A. If A, add an `Expertise` table and a `PersonExpertise` join.

---

## Organization

Government body, university, or NGO. Local or international.

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | string | |
| type | enum | GOVERNMENT_BODY / UNIVERSITY / NGO |
| locationType | enum | LOCAL / INTERNATIONAL |
| country | string? | |
| region | string? | |
| description | text? | |
| website | string? | |
| primaryContact | string? | Sensitive. Gated. |
| status | enum | ACTIVE / ARCHIVED |
| createdById | uuid | FK User |
| createdAt / updatedAt | timestamp | |
| deletedAt | timestamp? | Soft-delete only. |

Relations: many Affiliations (people tied to it), many Interactions, many TagAssignments.

Type-specific fields (a university has faculties, a govt body has mandates) can go in a JSON `metadata` field for now. Promote to real columns later if the client wants to filter on them.

---

## Affiliation

Links a Person to an Organization. Time-boxed. This is career history. **Past entries are kept, never deleted.**

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| personId | uuid | FK Person |
| organizationId | uuid | FK Organization |
| role | string | "Faculty", "Director", etc. |
| startDate | date | |
| endDate | date? | Null means current. |
| isCurrent | bool | Derived from endDate null. Store for fast filtering. |
| notes | text? | |
| createdAt / updatedAt | timestamp | |

Rules:

- A person can have many affiliations, including overlapping ones if real.
- "Current affiliation" is just the entry with `endDate` null. Surface it easily so teams see where someone is right now without digging.
- When someone leaves an org, set the endDate. Do not delete the row. The link to that org stays. That is how institutional memory holds.
- From the org side, list everyone ever affiliated, past and present.

---

## Interaction

QF's own relationship log with a Person or Organization. Separate from affiliations. This is not a job. It is a touchpoint between QF and the contact.

Polymorphic: attaches to either a Person or an Organization.

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| subjectType | enum | PERSON / ORGANIZATION |
| subjectId | uuid | Points at Person or Organization. |
| qfEntityId | uuid | Which QF entity engaged. FK QFEntity. |
| type | enum | SPEAKER / CONSULTANT / PANELIST / ADVISOR / GRANTEE / PARTNER / OTHER |
| title | string | Short label. "WISE 2021 keynote." |
| description | text? | |
| startDate | date | |
| endDate | date? | For ranges. Null for single-day. |
| relatedTagIds | relation? | Optional link to initiatives/themes. |
| recordedById | uuid | FK User |
| createdAt / updatedAt | timestamp | |
| deletedAt | timestamp? | Soft-delete only. |

This is the track that lets a profile show "spoke at WISE, then consulted on a project" under one record.

---

## Tag and TagAssignment

Typed tags. One profile carries several. Categories are extensible.

### Tag

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | string | "Women in Tech", "Grand Challenge 2". |
| categoryId | uuid | FK TagCategory |
| description | text? | |
| createdAt | timestamp | |

### TagCategory

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | string | "Strategic Initiative", "Theme", "Demographic". |
| description | text? | |

Admins can add categories and tags without a code change. Do not hardcode the category list as an enum.

### TagAssignment

Many-to-many, polymorphic across Person and Organization.

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| tagId | uuid | FK Tag |
| subjectType | enum | PERSON / ORGANIZATION |
| subjectId | uuid | |
| assignedById | uuid | FK User |
| assignedAt | timestamp | |

---

## Position

A key role a QF entity registers for succession. Owned by the entity.

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| qfEntityId | uuid | Owner. FK QFEntity. |
| title | string | "Strategic Advisory Board Seat". |
| type | enum | BOARD_SEAT / LEADERSHIP / ADVISORY / OTHER |
| description | text? | |
| criteria | text? | Experience criteria for fit. |
| status | enum | OPEN / WATCHING / FILLED / CLOSED |
| createdById | uuid | FK User |
| createdAt / updatedAt | timestamp | |

Visibility across entities is an open question. Confirm whether positions are private to the owner or visible to all.

---

## PositionMapping

Links a Position to a candidate Person. **Several per position. Status lives here.**

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| positionId | uuid | FK Position |
| personId | uuid | FK Person |
| status | enum/lookup | Shortlisted / Nominated / Under Review / Confirmed / Declined / Not Selected. **Not finalized. Confirm with client.** |
| notes | text? | |
| mappedById | uuid | FK User |
| mappedAt | timestamp | |
| statusUpdatedAt | timestamp | |

Notes:

- Same person can be mapped to multiple positions, with a different status in each.
- Status describes this specific person-to-position link. Nothing else.
- Because status may change wording, store status values as a lookup table rather than a hard enum, so the client can adjust without a migration. Confirm the stages first.

---

## QFEntity

The internal QF entity. The tenant. Owns users, branding, registered positions.

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | string | "WISE", "QF R&D". |
| slug | string | Subdomain. `wise`, `rnd`. Unique. |
| logoUrl | string? | Branding. |
| primaryColor | string? | Branding. |
| status | enum | ACTIVE / INACTIVE |
| createdAt | timestamp | |

This does **not** scope directory data. It scopes users, access, branding, and position ownership only.

---

## User

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| qfEntityId | uuid | Home entity. FK QFEntity. |
| name | string | |
| email | string | Unique. |
| roleId | uuid | FK Role. |
| status | enum | ACTIVE / SUSPENDED |
| lastLoginAt | timestamp? | |
| createdAt | timestamp | |

A user belongs to one QF entity. They log in through that entity's door.

---

## Role and AccessGrant

Baseline permissions plus per-profile overrides. Full logic in `access-control.md`.

### Role

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| name | string | SUPER_ADMIN / ENTITY_ADMIN / EDITOR / CONTRIBUTOR / VIEWER |
| permissions | json | Baseline permission set. |

### AccessGrant

A specific grant on a specific profile, for a specific entity or user. This is how "Strategic Partnerships has full edit on this institution, another team is view-only" works.

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| subjectType | enum | ENTITY / USER |
| subjectId | uuid | QFEntity or User. |
| resourceType | enum | PERSON / ORGANIZATION |
| resourceId | uuid | |
| level | enum | VIEW / EDIT / FULL |
| grantedById | uuid | FK User |
| createdAt | timestamp | |

---

## ImportBatch and ImportRow

Legacy import staging. Nothing touches live data until it is committed.

### ImportBatch

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| fileName | string | |
| source | string? | Which QF center the file came from. |
| status | enum | UPLOADED / MAPPING / VALIDATING / READY / COMMITTED / FAILED |
| rowCount | int | |
| matchedCount | int | Rows matched to existing profiles. |
| newCount | int | Rows that will create new profiles. |
| duplicateCount | int | Flagged for human resolution. |
| uploadedById | uuid | FK User |
| createdAt | timestamp | |

### ImportRow

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| batchId | uuid | FK ImportBatch |
| rawData | json | Original row. Preserved. |
| mappedData | json | After column mapping. |
| matchCandidateId | uuid? | Likely existing profile. |
| matchConfidence | float? | For dedupe ranking. |
| resolution | enum | PENDING / LINK / CREATE_NEW / SKIP |
| createdAt | timestamp | |

Dedupe matches on name, contact, and affiliation. A human resolves anything uncertain before commit.

---

## AuditLog

Every mutation writes one. Government-sensitive data needs a trail.

| Field | Type | Notes |
|---|---|---|
| id | uuid | PK |
| userId | uuid | Who. |
| qfEntityId | uuid | From which entity. |
| action | enum | CREATE / UPDATE / DELETE / GRANT / IMPORT / MAP / STATUS_CHANGE |
| resourceType | string | |
| resourceId | uuid | |
| before | json? | |
| after | json? | |
| createdAt | timestamp | |

---

## Prisma sketch

A starting point. Not complete. Fill in relations, indexes, and the lookup tables for statuses. Use this to get going, then refine.

```prisma
// Shared directory. NOT tenant-scoped.

model Person {
  id            String        @id @default(uuid())
  fullName      String
  honorific     String?
  primaryEmail  String?
  phone         String?
  locationType  LocationType
  country       String?
  region        String?
  bio           String?
  status        RecordStatus  @default(ACTIVE)
  createdById   String
  affiliations  Affiliation[]
  mappings      PositionMapping[]
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  deletedAt     DateTime?
}

model Organization {
  id            String        @id @default(uuid())
  name          String
  type          OrgType
  locationType  LocationType
  country       String?
  region        String?
  description   String?
  website       String?
  primaryContact String?
  metadata      Json?
  status        RecordStatus  @default(ACTIVE)
  createdById   String
  affiliations  Affiliation[]
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  deletedAt     DateTime?
}

model Affiliation {
  id             String       @id @default(uuid())
  personId       String
  organizationId String
  role           String
  startDate      DateTime
  endDate        DateTime?
  isCurrent      Boolean      @default(true)
  notes          String?
  person         Person       @relation(fields: [personId], references: [id])
  organization   Organization @relation(fields: [organizationId], references: [id])
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt

  @@index([personId])
  @@index([organizationId])
  @@index([isCurrent])
}

model Position {
  id          String            @id @default(uuid())
  qfEntityId  String
  title       String
  type        PositionType
  description String?
  criteria    String?
  status      PositionStatus    @default(OPEN)
  createdById String
  mappings    PositionMapping[]
  createdAt   DateTime          @default(now())
  updatedAt   DateTime          @updatedAt
}

model PositionMapping {
  id              String   @id @default(uuid())
  positionId      String
  personId        String
  statusId        String   // lookup table, not enum
  notes           String?
  mappedById      String
  position        Position @relation(fields: [positionId], references: [id])
  person          Person   @relation(fields: [personId], references: [id])
  mappedAt        DateTime @default(now())
  statusUpdatedAt DateTime @updatedAt

  @@index([positionId])
  @@index([personId])
}

enum LocationType { LOCAL INTERNATIONAL }
enum OrgType { GOVERNMENT_BODY UNIVERSITY NGO }
enum RecordStatus { ACTIVE ARCHIVED }
enum PositionType { BOARD_SEAT LEADERSHIP ADVISORY OTHER }
enum PositionStatus { OPEN WATCHING FILLED CLOSED }
```

Interaction, Tag, TagCategory, TagAssignment, QFEntity, User, Role, AccessGrant, ImportBatch, ImportRow, and AuditLog still need writing out. The tables above give you the fields.
