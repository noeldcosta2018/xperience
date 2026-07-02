import { canAddInteractions, canAccessAdmin, canEditProfiles } from "./can";

// How much a user's ENTITY may touch a specific profile. Read is open to all
// authenticated users (v1), so the floor is VIEW.
export type AccessLevel = "NONE" | "VIEW" | "EDIT" | "FULL";

const ORDER: Record<AccessLevel, number> = { NONE: 0, VIEW: 1, EDIT: 2, FULL: 3 };

export function atLeast(level: AccessLevel, min: AccessLevel): boolean {
  return ORDER[level] >= ORDER[min];
}

export type AccessContext = {
  roleName: string;
  userEntityId: string;
  userId: string;
};

export type ResourceAccess = {
  ownerEntityId: string | null;
  grants: {
    subjectType: "ENTITY" | "USER";
    subjectId: string;
    level: "VIEW" | "EDIT" | "FULL";
  }[];
};

// Resolve the effective resource access level: highest of the role baseline
// (read-open VIEW / super-admin FULL), ownership (owner entity → FULL), and any
// grant addressed to the user's entity or the user directly.
export function resolveResourceLevel(
  ctx: AccessContext,
  resource: ResourceAccess,
): AccessLevel {
  if (ctx.roleName === "SUPER_ADMIN") return "FULL";

  let best: AccessLevel = "VIEW"; // read is open to all authenticated users

  if (resource.ownerEntityId && resource.ownerEntityId === ctx.userEntityId) {
    best = "FULL";
  }

  for (const g of resource.grants) {
    const matches =
      (g.subjectType === "ENTITY" && g.subjectId === ctx.userEntityId) ||
      (g.subjectType === "USER" && g.subjectId === ctx.userId);
    if (matches && ORDER[g.level] > ORDER[best]) best = g.level;
  }

  return best;
}

// An action is allowed iff the ROLE permits that kind of action AND the resource
// access LEVEL is sufficient.
export function canEditProfile(roleName: string, level: AccessLevel): boolean {
  return canEditProfiles(roleName) && atLeast(level, "EDIT");
}

export function canContribute(roleName: string, level: AccessLevel): boolean {
  return canAddInteractions(roleName) && atLeast(level, "EDIT");
}

export function canManageGrants(roleName: string, level: AccessLevel): boolean {
  // Only entity/super admins grant access, and only on profiles they fully control.
  return canAccessAdmin(roleName) && atLeast(level, "FULL");
}
