"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";
import type { SearchFilters } from "@/lib/search/params";

const ORG_TYPES: { value: string; label: string }[] = [
  { value: "GOVERNMENT_BODY", label: "Government body" },
  { value: "UNIVERSITY", label: "University" },
  { value: "NGO", label: "NGO" },
];

// A plain GET form: submitting serializes all controls into the URL, which the
// server /directory page reads back via parseSearchParams. Voice search writes
// into the query input by id.
export function SearchControls({
  filters,
  expertise,
  tagCategories,
}: {
  filters: SearchFilters;
  expertise: { id: string; name: string }[];
  tagCategories: { id: string; name: string; tags: { id: string; name: string }[] }[];
}) {
  return (
    <form action="/directory" method="get" className="flex flex-col gap-4">
      {/* Search bar with voice */}
      <div className="flex items-center gap-2">
        <Input
          id="directory-q"
          name="q"
          data-testid="search-input"
          defaultValue={filters.q}
          placeholder="Search people and organizations by name, expertise, region…"
          className="flex-1"
        />
        <VoiceInput targetId="directory-q" />
        <Button type="submit">Search</Button>
      </div>

      {/* Scope */}
      <div className="flex gap-4 text-sm">
        {(["all", "people", "orgs"] as const).map((s) => (
          <label key={s} className="flex items-center gap-1.5">
            <input type="radio" name="scope" value={s} defaultChecked={filters.scope === s} />
            {s === "all" ? "All" : s === "people" ? "People" : "Organizations"}
          </label>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label className="text-sm font-medium">Region</label>
          <Input name="region" defaultValue={filters.region} placeholder="e.g. MENA" />
        </div>
        <div className="grid gap-1.5">
          <label className="text-sm font-medium">Location</label>
          <select
            name="locationType"
            defaultValue={filters.locationType ?? ""}
            className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
          >
            <option value="">Any</option>
            <option value="LOCAL">Local</option>
            <option value="INTERNATIONAL">International</option>
          </select>
        </div>
      </div>

      {expertise.length > 0 && (
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Expertise</legend>
          <div className="flex flex-wrap gap-3">
            {expertise.map((e) => (
              <label key={e.id} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  name="expertise"
                  value={e.id}
                  defaultChecked={filters.expertiseIds.includes(e.id)}
                />
                {e.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Organization type</legend>
        <div className="flex flex-wrap gap-3">
          {ORG_TYPES.map((t) => (
            <label key={t.value} className="flex items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                name="orgType"
                value={t.value}
                defaultChecked={filters.orgTypes.includes(t.value)}
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>

      {tagCategories.some((c) => c.tags.length > 0) && (
        <fieldset className="grid gap-2">
          <legend className="text-sm font-medium">Tags</legend>
          {tagCategories
            .filter((c) => c.tags.length > 0)
            .map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs font-medium">
                  <input
                    type="checkbox"
                    name="category"
                    value={c.id}
                    defaultChecked={filters.categoryIds.includes(c.id)}
                  />
                  {c.name}:
                </label>
                {c.tags.map((t) => (
                  <label key={t.id} className="flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      name="tag"
                      value={t.id}
                      defaultChecked={filters.tagIds.includes(t.id)}
                    />
                    {t.name}
                  </label>
                ))}
              </div>
            ))}
        </fieldset>
      )}

      <div className="flex gap-4 text-sm">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" name="current" value="1" defaultChecked={filters.currentAffiliation} />
          Has current affiliation
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" name="qf" value="1" defaultChecked={filters.qfInvolvement} />
          Previous QF involvement
        </label>
      </div>

      <div>
        <Button type="submit" data-testid="apply-filters">
          Apply filters
        </Button>
      </div>
    </form>
  );
}
