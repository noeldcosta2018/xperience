"use client";

import { Search, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { VoiceInput } from "@/components/voice/VoiceInput";
import type { SearchFilters } from "@/lib/search/params";

const ORG_TYPES: { value: string; label: string }[] = [
  { value: "GOVERNMENT_BODY", label: "Government body" },
  { value: "UNIVERSITY", label: "University" },
  { value: "NGO", label: "NGO" },
];

// Toggle-chip: a checkbox/radio visually rendered as a pill. The real control
// stays in the DOM, overlaid transparently across the chip (controlOverlay) so
// the whole pill is clickable/keyboard-focusable and form serialization is
// unchanged.
const chip =
  "relative inline-flex cursor-pointer select-none items-center rounded-full border border-border bg-transparent px-3.5 py-1.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground has-[:checked]:border-coral/70 has-[:checked]:bg-coral/12 has-[:checked]:text-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring";

const controlOverlay = "absolute inset-0 cursor-pointer appearance-none opacity-0 outline-none";

const legend =
  "mb-2.5 text-[13px] font-medium tracking-wide text-muted-foreground";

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
    <form action="/directory" method="get" className="flex flex-col gap-6">
      {/* Search bar with voice */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="focus-within:border-coral/70 bg-ink-elevated relative flex-1 rounded-full border border-border transition-colors">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-5 h-5 w-5 -translate-y-1/2"
            aria-hidden
          />
          <Input
            id="directory-q"
            name="q"
            data-testid="search-input"
            defaultValue={filters.q}
            placeholder="Search people and organizations by name, expertise, region…"
            className="h-14 rounded-full border-0 bg-transparent pr-14 pl-14 text-base shadow-none focus-visible:ring-0"
          />
          <div className="absolute top-1/2 right-3 -translate-y-1/2">
            <VoiceInput targetId="directory-q" />
          </div>
        </div>
        <Button
          type="submit"
          className="h-14 gap-2 rounded-full px-7 text-[15px] sm:h-auto sm:self-stretch"
        >
          Search
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Scope — segmented control */}
      <div className="bg-ink-elevated inline-flex w-fit rounded-full border border-border p-1">
        {(["all", "people", "orgs"] as const).map((s) => (
          <label
            key={s}
            className="text-muted-foreground has-[:checked]:bg-coral has-[:checked]:text-ink relative cursor-pointer rounded-full px-4 py-1.5 text-sm transition-colors duration-200 has-[:checked]:font-medium"
          >
            <input
              type="radio"
              name="scope"
              value={s}
              defaultChecked={filters.scope === s}
              className={controlOverlay}
            />
            {s === "all" ? "All" : s === "people" ? "People" : "Organizations"}
          </label>
        ))}
      </div>

      {/* Filter panel */}
      <div className="bg-card rounded-xl border border-border p-6">
        <div className="mb-5 flex items-center gap-2">
          <span className="bg-turquoise h-2.5 w-2.5" aria-hidden />
          <h2 className="text-sm font-medium tracking-wide">Refine results</h2>
        </div>

        <div className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label htmlFor="region" className={legend + " mb-0"}>
                Region
              </label>
              <Input
                id="region"
                name="region"
                defaultValue={filters.region}
                placeholder="e.g. MENA"
                className="bg-ink-elevated"
              />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="locationType" className={legend + " mb-0"}>
                Location
              </label>
              <select
                id="locationType"
                name="locationType"
                defaultValue={filters.locationType ?? ""}
                className="border-input bg-ink-elevated h-9 rounded-md border px-3 text-sm"
              >
                <option value="">Any</option>
                <option value="LOCAL">Local</option>
                <option value="INTERNATIONAL">International</option>
              </select>
            </div>
          </div>

          {expertise.length > 0 && (
            <fieldset>
              <legend className={legend}>Expertise</legend>
              <div className="flex flex-wrap gap-2">
                {expertise.map((e) => (
                  <label key={e.id} className={chip}>
                    <input
                      type="checkbox"
                      name="expertise"
                      value={e.id}
                      defaultChecked={filters.expertiseIds.includes(e.id)}
                      className={controlOverlay}
                    />
                    {e.name}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset>
            <legend className={legend}>Organization type</legend>
            <div className="flex flex-wrap gap-2">
              {ORG_TYPES.map((t) => (
                <label key={t.value} className={chip}>
                  <input
                    type="checkbox"
                    name="orgType"
                    value={t.value}
                    defaultChecked={filters.orgTypes.includes(t.value)}
                    className={controlOverlay}
                  />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>

          {tagCategories.some((c) => c.tags.length > 0) && (
            <fieldset className="flex flex-col gap-3">
              <legend className={legend}>Tags</legend>
              {tagCategories
                .filter((c) => c.tags.length > 0)
                .map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-2">
                    <label className={chip + " border-turquoise/40"}>
                      <input
                        type="checkbox"
                        name="category"
                        value={c.id}
                        defaultChecked={filters.categoryIds.includes(c.id)}
                        className={controlOverlay}
                      />
                      {c.name}
                    </label>
                    {c.tags.map((t) => (
                      <label key={t.id} className={chip}>
                        <input
                          type="checkbox"
                          name="tag"
                          value={t.id}
                          defaultChecked={filters.tagIds.includes(t.id)}
                          className={controlOverlay}
                        />
                        {t.name}
                      </label>
                    ))}
                  </div>
                ))}
            </fieldset>
          )}

          <fieldset>
            <legend className={legend}>QF relationship</legend>
            <div className="flex flex-wrap gap-2">
              <label className={chip}>
                <input
                  type="checkbox"
                  name="current"
                  value="1"
                  defaultChecked={filters.currentAffiliation}
                  className={controlOverlay}
                />
                Has current affiliation
              </label>
              <label className={chip}>
                <input
                  type="checkbox"
                  name="qf"
                  value="1"
                  defaultChecked={filters.qfInvolvement}
                  className={controlOverlay}
                />
                Previous QF involvement
              </label>
            </div>
          </fieldset>

          <div className="border-border flex justify-end border-t pt-5">
            <Button
              type="submit"
              variant="outline"
              data-testid="apply-filters"
              className="gap-2 rounded-full px-6"
            >
              Apply filters
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
