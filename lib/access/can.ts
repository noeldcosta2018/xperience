// Interim role-capability checks for Phase 2. The full grant model (per-profile
// AccessGrant + ownership) lands in Phase 5; this is the "logged-in users read,
// editors write" baseline from access-control.md's build note.

export type RoleName =
  | "SUPER_ADMIN"
  | "ENTITY_ADMIN"
  | "EDITOR"
  | "CONTRIBUTOR"
  | "VIEWER";

const EDIT_ROLES: readonly RoleName[] = ["SUPER_ADMIN", "ENTITY_ADMIN", "EDITOR"];
const INTERACTION_ROLES: readonly RoleName[] = [
  "SUPER_ADMIN",
  "ENTITY_ADMIN",
  "EDITOR",
  "CONTRIBUTOR",
];

// Create/edit/soft-delete profiles, and manage affiliations.
export function canEditProfiles(role: string): boolean {
  return EDIT_ROLES.includes(role as RoleName);
}

// Add/edit interactions (contributors can, on top of editors).
export function canAddInteractions(role: string): boolean {
  return INTERACTION_ROLES.includes(role as RoleName);
}

// Soft-delete / restore records.
export function canDelete(role: string): boolean {
  return EDIT_ROLES.includes(role as RoleName);
}

// Confirm a profile as entity-validated, or flag it for update (R3). An
// accountable sign-off, so editors and up. Which entity signs off is recorded.
export function canValidateProfiles(role: string): boolean {
  return EDIT_ROLES.includes(role as RoleName);
}

// Manage the shared taxonomies (tag categories + tags) in the admin module.
export function canManageTaxonomies(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ENTITY_ADMIN";
}

// Assign/unassign tags on a profile — contributors and up ("add tags").
export function canAssignTags(role: string): boolean {
  return INTERACTION_ROLES.includes(role as RoleName);
}

// Access the admin module at all.
export function canAccessAdmin(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ENTITY_ADMIN";
}

// Register/manage succession positions (decision #5). Entity ownership of the
// specific position is checked server-side for ENTITY_ADMIN.
export function canRegisterPositions(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ENTITY_ADMIN";
}

// Run legacy-data imports — admin-level (decision #5, "likely admin-level").
export function canImport(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ENTITY_ADMIN";
}

// Manage QF entities (system admin).
export function canManageEntities(role: string): boolean {
  return role === "SUPER_ADMIN";
}

// Provision/manage users. ENTITY_ADMIN is scoped to its own entity server-side.
export function canManageUsers(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ENTITY_ADMIN";
}

// View the audit trail. ENTITY_ADMIN sees only its own entity's rows.
export function canViewAudit(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "ENTITY_ADMIN";
}

// Review all access grants (system admin).
export function canViewGrants(role: string): boolean {
  return role === "SUPER_ADMIN";
}
