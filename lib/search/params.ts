// Pure parsing/serialization of directory search state to/from URL params.
// No DB, framework-agnostic, unit-testable.

export type SearchScope = "all" | "people" | "orgs";

export type SearchFilters = {
  q: string;
  scope: SearchScope;
  expertiseIds: string[];
  region: string;
  locationType: "LOCAL" | "INTERNATIONAL" | null;
  orgTypes: string[]; // GOVERNMENT_BODY | UNIVERSITY | NGO
  tagIds: string[];
  categoryIds: string[];
  currentAffiliation: boolean;
  qfInvolvement: boolean;
};

export type RawSearchParams = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string {
  if (Array.isArray(v)) return v[0] ?? "";
  return v ?? "";
}
function many(v: string | string[] | undefined): string[] {
  if (v === undefined) return [];
  return (Array.isArray(v) ? v : [v]).filter((s) => s !== "");
}

export function parseSearchParams(sp: RawSearchParams): SearchFilters {
  const scopeRaw = one(sp.scope);
  const scope: SearchScope =
    scopeRaw === "people" || scopeRaw === "orgs" ? scopeRaw : "all";

  const lt = one(sp.locationType);
  const locationType = lt === "LOCAL" || lt === "INTERNATIONAL" ? lt : null;

  return {
    q: one(sp.q).trim(),
    scope,
    expertiseIds: many(sp.expertise),
    region: one(sp.region).trim(),
    locationType,
    orgTypes: many(sp.orgType),
    tagIds: many(sp.tag),
    categoryIds: many(sp.category),
    currentAffiliation: one(sp.current) === "1",
    qfInvolvement: one(sp.qf) === "1",
  };
}

export function hasTextQuery(f: SearchFilters): boolean {
  return f.q.length > 0;
}

export function hasActiveFilters(f: SearchFilters): boolean {
  return Boolean(
    f.q ||
      f.expertiseIds.length ||
      f.region ||
      f.locationType ||
      f.orgTypes.length ||
      f.tagIds.length ||
      f.categoryIds.length ||
      f.currentAffiliation ||
      f.qfInvolvement,
  );
}

// People-only filters that no organization can satisfy — used to skip the org
// query when they're active.
export function hasPeopleOnlyFilters(f: SearchFilters): boolean {
  return Boolean(f.expertiseIds.length || f.currentAffiliation);
}

export function toQueryString(f: SearchFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.scope !== "all") p.set("scope", f.scope);
  for (const e of f.expertiseIds) p.append("expertise", e);
  if (f.region) p.set("region", f.region);
  if (f.locationType) p.set("locationType", f.locationType);
  for (const t of f.orgTypes) p.append("orgType", t);
  for (const t of f.tagIds) p.append("tag", t);
  for (const c of f.categoryIds) p.append("category", c);
  if (f.currentAffiliation) p.set("current", "1");
  if (f.qfInvolvement) p.set("qf", "1");
  return p.toString();
}
