"use client";

import { Search, ArrowRight, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { XperienceButton } from "@/components/ui/xperience-button";
import { VoiceInput } from "@/components/voice/VoiceInput";
import { TypingText } from "@/components/search/TypingText";
import { RelationshipField } from "@/components/hero/RelationshipField";
import { useT } from "@/components/i18n/I18nProvider";
import type { SearchFilters } from "@/lib/search/params";

const ORG_TYPES: { value: string; labelKey: string }[] = [
  { value: "GOVERNMENT_BODY", labelKey: "dir.typeGovernmentBody" },
  { value: "UNIVERSITY", labelKey: "dir.typeUniversity" },
  { value: "NGO", labelKey: "dir.typeNgo" },
];

// Toggle-chip: a checkbox/radio visually rendered as a pill. The real control
// stays in the DOM, overlaid transparently across the chip (controlOverlay) so
// the whole pill is clickable/keyboard-focusable and form serialization is
// unchanged.
const chip =
  "xp-chip relative inline-flex cursor-pointer select-none items-center rounded-full border border-border bg-transparent px-3.5 py-1.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground has-[:checked]:border-coral/70 has-[:checked]:bg-coral/12 has-[:checked]:text-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring";

const controlOverlay = "absolute inset-0 cursor-pointer appearance-none opacity-0 outline-none";

const legend =
  "mb-2.5 text-[13px] font-medium tracking-wide text-muted-foreground";

// Collapsible filter group. Uses a native <details> so it works without JS and
// stays keyboard-accessible; inputs live inside and still serialize when closed.
// Opens by default when the group already has an active selection.
function AccSection({
  title,
  count,
  selectedLabel,
  children,
}: {
  title: string;
  count: number;
  selectedLabel: string;
  children: React.ReactNode;
}) {
  return (
    <details className="xp-acc" open={count > 0}>
      <summary>
        <span>{title}</span>
        <span className="text-foreground-muted me-auto flex items-center gap-2 text-xs font-normal">
          {count > 0 && <span>{count} {selectedLabel}</span>}
          <ChevronDown className="xp-acc-chevron h-4 w-4" aria-hidden />
        </span>
      </summary>
      <div className="xp-acc-body">{children}</div>
    </details>
  );
}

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
  const t = useT();
  return (
    <form action="/directory" method="get" className="flex flex-col gap-8">
      {/* Signature hero: the Relationship Intelligence Field, with the heading,
          copy and search above it. Full-bleed to the container edges. */}
      <div className="xp-hero-bleed">
        <RelationshipField>
          <div className="mx-auto flex min-h-[calc(100svh-60px)] max-w-6xl flex-col justify-center px-6 py-14 sm:min-h-[420px] sm:justify-start sm:py-16 lg:min-h-[460px] lg:py-20">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2.5">
                <span className="bg-coral h-2 w-2" aria-hidden />
                <span className="text-[color:var(--hero-eyebrow)] text-xs font-medium tracking-[0.22em] uppercase">
                  {t("hero.eyebrow")}
                </span>
              </div>
              <h1 className="xp-hero-title mt-5 text-4xl leading-[1.06] font-medium text-balance text-[color:var(--hero-ink)] sm:text-5xl">
                {t("hero.buildPrefix")}{" "}
                <span className="bg-coral box-decoration-clone px-1.5 text-white">
                  <TypingText text={t("hero.highlight")} />
                </span>{" "}
                {t("hero.buildSuffix")}
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[color:var(--hero-ink-muted)]">
                {t("hero.subcopy")}
              </p>

              {/* Search bar with voice */}
              <div className="mt-8 flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center">
                <div className="xp-searchbar relative flex-1 rounded-full border backdrop-blur-sm transition-colors">
                  <Search
                    className="pointer-events-none absolute top-1/2 start-5 h-5 w-5 -translate-y-1/2 text-[color:var(--hero-search-ph)]"
                    aria-hidden
                  />
                  <Input
                    id="directory-q"
                    name="q"
                    data-testid="search-input"
                    defaultValue={filters.q}
                    placeholder={t("hero.searchPlaceholder")}
                    className="h-14 rounded-full border-0 bg-transparent px-14 text-base text-[color:var(--hero-search-ink)] shadow-none placeholder:text-[color:var(--hero-search-ph)] focus-visible:ring-0"
                  />
                  <div className="absolute top-1/2 end-3 -translate-y-1/2">
                    <VoiceInput targetId="directory-q" />
                  </div>
                </div>
                <XperienceButton
                  type="submit"
                  variant="primary"
                  pill
                  trailingIcon={<ArrowRight className="xp-flip-rtl h-4 w-4" />}
                  className="h-14 px-7 text-[15px] sm:self-stretch"
                >
                  {t("hero.search")}
                </XperienceButton>
              </div>
            </div>
          </div>
        </RelationshipField>
      </div>

      {/* Scope: segmented control */}
      <div className="xp-scope bg-muted inline-flex w-fit rounded-full border border-border p-1">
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
            {s === "all"
              ? t("hero.scopeAll")
              : s === "people"
                ? t("hero.scopePeople")
                : t("hero.scopeOrgs")}
          </label>
        ))}
      </div>

      {/* Filter panel */}
      <div className="xp-filter-panel bg-card rounded-xl border border-border p-6">
        <div className="mb-5 flex items-center gap-2">
          <span className="bg-turquoise h-2.5 w-2.5" aria-hidden />
          <h2 className="text-sm font-medium tracking-wide">{t("hero.refineResults")}</h2>
        </div>

        <div className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label htmlFor="region" className={legend + " mb-0"}>
                {t("dir.region")}
              </label>
              <Input id="region" name="region" defaultValue={filters.region} placeholder={t("dir.regionPlaceholder")} />
            </div>
            <div className="grid gap-1.5">
              <label htmlFor="locationType" className={legend + " mb-0"}>
                {t("dir.location")}
              </label>
              <select
                id="locationType"
                name="locationType"
                defaultValue={filters.locationType ?? ""}
                className="border-input bg-background h-9 rounded-md border px-3 text-sm"
              >
                <option value="">{t("dir.locationAny")}</option>
                <option value="LOCAL">{t("dir.locationLocal")}</option>
                <option value="INTERNATIONAL">{t("dir.locationInternational")}</option>
              </select>
            </div>
          </div>

          {/* Collapsible filter groups */}
          <div className="border-border border-t">
            {expertise.length > 0 && (
              <AccSection title={t("dir.expertise")} count={filters.expertiseIds.length} selectedLabel={t("dir.selected")}>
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
              </AccSection>
            )}

            <AccSection title={t("dir.organizationType")} count={filters.orgTypes.length} selectedLabel={t("dir.selected")}>
              <div className="flex flex-wrap gap-2">
                {ORG_TYPES.map((ot) => (
                  <label key={ot.value} className={chip}>
                    <input
                      type="checkbox"
                      name="orgType"
                      value={ot.value}
                      defaultChecked={filters.orgTypes.includes(ot.value)}
                      className={controlOverlay}
                    />
                    {t(ot.labelKey)}
                  </label>
                ))}
              </div>
            </AccSection>

            {tagCategories.some((c) => c.tags.length > 0) && (
              <AccSection
                title={t("dir.tags")}
                count={filters.categoryIds.length + filters.tagIds.length}
                selectedLabel={t("dir.selected")}
              >
                <div className="flex flex-col gap-3">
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
                </div>
              </AccSection>
            )}

            <AccSection
              title={t("dir.qfRelationship")}
              count={(filters.currentAffiliation ? 1 : 0) + (filters.qfInvolvement ? 1 : 0)}
              selectedLabel={t("dir.selected")}
            >
              <div className="flex flex-wrap gap-2">
                <label className={chip}>
                  <input
                    type="checkbox"
                    name="current"
                    value="1"
                    defaultChecked={filters.currentAffiliation}
                    className={controlOverlay}
                  />
                  {t("dir.hasCurrentAffiliation")}
                </label>
                <label className={chip}>
                  <input
                    type="checkbox"
                    name="qf"
                    value="1"
                    defaultChecked={filters.qfInvolvement}
                    className={controlOverlay}
                  />
                  {t("dir.previousQfInvolvement")}
                </label>
              </div>
            </AccSection>
          </div>

          <div className="border-border flex justify-end border-t pt-5">
            <XperienceButton
              type="submit"
              variant="secondary"
              data-testid="apply-filters"
              trailingIcon={<ArrowRight className="xp-flip-rtl h-4 w-4" />}
              className="px-6"
            >
              {t("hero.applyFilters")}
            </XperienceButton>
          </div>
        </div>
      </div>
    </form>
  );
}
