import { describe, it, expect } from "vitest";
import {
  atLeast,
  resolveResourceLevel,
  canEditProfile,
  canContribute,
  canManageGrants,
  type AccessContext,
  type ResourceAccess,
} from "@/lib/access/policy";

const WISE = "ent-wise";
const RND = "ent-rnd";

function ctx(roleName: string, userEntityId = RND, userId = "u1"): AccessContext {
  return { roleName, userEntityId, userId };
}
const owned: ResourceAccess = { ownerEntityId: RND, grants: [] };
const wiseOwned: ResourceAccess = { ownerEntityId: WISE, grants: [] };
const grantEditToRnd: ResourceAccess = {
  ownerEntityId: WISE,
  grants: [{ subjectType: "ENTITY", subjectId: RND, level: "EDIT" }],
};

describe("atLeast", () => {
  it("orders NONE < VIEW < EDIT < FULL", () => {
    expect(atLeast("FULL", "EDIT")).toBe(true);
    expect(atLeast("EDIT", "EDIT")).toBe(true);
    expect(atLeast("VIEW", "EDIT")).toBe(false);
    expect(atLeast("NONE", "VIEW")).toBe(false);
  });
});

describe("resolveResourceLevel", () => {
  it("super admin is FULL on everything", () => {
    expect(resolveResourceLevel(ctx("SUPER_ADMIN"), wiseOwned)).toBe("FULL");
  });

  it("owner entity gets FULL", () => {
    expect(resolveResourceLevel(ctx("EDITOR"), owned)).toBe("FULL");
  });

  it("non-owner with no grant gets VIEW (read open)", () => {
    expect(resolveResourceLevel(ctx("EDITOR"), wiseOwned)).toBe("VIEW");
    expect(resolveResourceLevel(ctx("ENTITY_ADMIN"), wiseOwned)).toBe("VIEW");
  });

  it("an entity grant raises the level for that entity", () => {
    expect(resolveResourceLevel(ctx("EDITOR"), grantEditToRnd)).toBe("EDIT");
  });

  it("ignores grants addressed to a different entity", () => {
    const other: ResourceAccess = {
      ownerEntityId: WISE,
      grants: [{ subjectType: "ENTITY", subjectId: "ent-other", level: "FULL" }],
    };
    expect(resolveResourceLevel(ctx("EDITOR"), other)).toBe("VIEW");
  });

  it("honors a user-level grant to the specific user", () => {
    const userGrant: ResourceAccess = {
      ownerEntityId: WISE,
      grants: [{ subjectType: "USER", subjectId: "u1", level: "FULL" }],
    };
    expect(resolveResourceLevel(ctx("CONTRIBUTOR"), userGrant)).toBe("FULL");
  });

  it("takes the highest applicable level", () => {
    const mixed: ResourceAccess = {
      ownerEntityId: RND, // owner → FULL
      grants: [{ subjectType: "ENTITY", subjectId: RND, level: "VIEW" }],
    };
    expect(resolveResourceLevel(ctx("EDITOR"), mixed)).toBe("FULL");
  });
});

describe("combined capability checks (role x level)", () => {
  it("editing needs an editing role AND >= EDIT level", () => {
    expect(canEditProfile("EDITOR", "FULL")).toBe(true);
    expect(canEditProfile("EDITOR", "EDIT")).toBe(true);
    expect(canEditProfile("EDITOR", "VIEW")).toBe(false); // has role, lacks access
    expect(canEditProfile("CONTRIBUTOR", "FULL")).toBe(false); // access, wrong role
    expect(canEditProfile("VIEWER", "FULL")).toBe(false);
  });

  it("contributing needs a contributor+ role AND >= EDIT level", () => {
    expect(canContribute("CONTRIBUTOR", "EDIT")).toBe(true);
    expect(canContribute("CONTRIBUTOR", "VIEW")).toBe(false);
    expect(canContribute("EDITOR", "FULL")).toBe(true);
    expect(canContribute("VIEWER", "FULL")).toBe(false);
  });

  it("managing grants needs an admin role AND FULL level", () => {
    expect(canManageGrants("ENTITY_ADMIN", "FULL")).toBe(true);
    expect(canManageGrants("ENTITY_ADMIN", "EDIT")).toBe(false);
    expect(canManageGrants("EDITOR", "FULL")).toBe(false);
    expect(canManageGrants("SUPER_ADMIN", "FULL")).toBe(true);
  });
});
