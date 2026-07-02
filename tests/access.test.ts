import { describe, it, expect } from "vitest";
import {
  canAddInteractions,
  canAccessAdmin,
  canAssignTags,
  canDelete,
  canEditProfiles,
  canManageTaxonomies,
} from "@/lib/access/can";

describe("role capabilities (interim, pre-Phase 5)", () => {
  it("editors and admins can edit profiles; contributors and viewers cannot", () => {
    expect(canEditProfiles("SUPER_ADMIN")).toBe(true);
    expect(canEditProfiles("ENTITY_ADMIN")).toBe(true);
    expect(canEditProfiles("EDITOR")).toBe(true);
    expect(canEditProfiles("CONTRIBUTOR")).toBe(false);
    expect(canEditProfiles("VIEWER")).toBe(false);
  });

  it("contributors can add interactions; viewers cannot", () => {
    expect(canAddInteractions("CONTRIBUTOR")).toBe(true);
    expect(canAddInteractions("EDITOR")).toBe(true);
    expect(canAddInteractions("VIEWER")).toBe(false);
  });

  it("only editors+ can delete", () => {
    expect(canDelete("EDITOR")).toBe(true);
    expect(canDelete("CONTRIBUTOR")).toBe(false);
    expect(canDelete("VIEWER")).toBe(false);
  });

  it("super and entity admins manage taxonomies + access admin; editors cannot", () => {
    expect(canManageTaxonomies("SUPER_ADMIN")).toBe(true);
    expect(canManageTaxonomies("ENTITY_ADMIN")).toBe(true);
    expect(canManageTaxonomies("EDITOR")).toBe(false);
    expect(canAccessAdmin("ENTITY_ADMIN")).toBe(true);
    expect(canAccessAdmin("EDITOR")).toBe(false);
  });

  it("contributors and up can assign tags; viewers cannot", () => {
    expect(canAssignTags("CONTRIBUTOR")).toBe(true);
    expect(canAssignTags("EDITOR")).toBe(true);
    expect(canAssignTags("VIEWER")).toBe(false);
  });
});
