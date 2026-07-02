import Link from "next/link";
import { ArrowUpRight, MapPin } from "lucide-react";
import { parseSearchParams, hasActiveFilters } from "@/lib/search/params";
import { searchDirectory } from "@/lib/search/query";
import { listExpertise, listActiveTagsGrouped } from "@/lib/directory/queries";
import { SearchControls } from "@/components/search/SearchControls";
import { Portrait } from "@/components/directory/Portrait";
import { OrgMonogram } from "@/components/directory/OrgMonogram";

const TYPE_LABEL: Record<string, string> = {
  GOVERNMENT_BODY: "Government body",
  UNIVERSITY: "University",
  NGO: "NGO",
};

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = parseSearchParams(await searchParams);
  const active = hasActiveFilters(filters);

  const [expertise, tagCategories, results] = await Promise.all([
    listExpertise(),
    listActiveTagsGrouped(),
    active ? searchDirectory(filters) : Promise.resolve(null),
  ]);

  const total = results ? results.counts.people + results.counts.organizations : 0;

  return (
    <div className="flex flex-col gap-10">
      {/* Editorial header */}
      <header className="xp-grid border-border relative -mx-6 -mt-6 border-b px-6 pt-12 pb-10">
        <div className="flex items-center gap-2.5">
          <span className="bg-coral h-2 w-2" aria-hidden />
          <span className="text-turquoise text-xs font-medium tracking-[0.22em] uppercase">
            Directory
          </span>
        </div>
        <h1 className="xp-serif mt-5 max-w-3xl text-4xl leading-[1.06] font-medium tracking-tight text-balance sm:text-5xl">
          The people and organizations{" "}
          <span className="bg-turquoise text-ink box-decoration-clone px-1.5">
            Qatar Foundation
          </span>{" "}
          knows.
        </h1>
        <p className="text-muted-foreground mt-5 max-w-xl text-[15px] leading-relaxed">
          Search talent and partners by expertise, region and QF relationship —
          one shared directory across every entity.
        </p>
      </header>

      <SearchControls filters={filters} expertise={expertise} tagCategories={tagCategories} />

      {results && (
        <div data-testid="search-results" className="flex flex-col gap-5">
          <div className="border-border flex items-baseline justify-between border-b pb-3">
            <h2 className="xp-serif text-xl font-medium">Results</h2>
            <p className="text-muted-foreground text-sm" data-testid="result-count">
              <span className="text-foreground font-medium">{total}</span> result
              {total === 1 ? "" : "s"}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {results.people.map((p) => {
              const current = p.affiliations[0];
              return (
                <Link
                  key={p.id}
                  href={`/people/${p.id}`}
                  data-testid="result-person"
                  className="group bg-card hover:border-coral/50 flex flex-col gap-3 rounded-xl border border-border p-5 transition-colors duration-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Portrait name={p.fullName} gender={p.gender} id={p.id} className="h-11 w-11" />
                      <span className="text-[15px] leading-tight font-medium">
                        {p.honorific ? `${p.honorific} ` : ""}
                        {p.fullName}
                      </span>
                    </div>
                    <ArrowUpRight className="text-muted-foreground group-hover:text-coral h-4 w-4 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                  <p className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-sm">
                    <MapPin className="h-3.5 w-3.5" aria-hidden />
                    {p.locationType === "LOCAL" ? "Local" : "International"}
                    {p.region ? ` · ${p.region}` : ""}
                    {current ? ` · ${current.role} at ${current.organization.name}` : ""}
                  </p>
                  {p.expertise.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {p.expertise.map((pe) => (
                        <span
                          key={pe.id}
                          className="border-border text-muted-foreground rounded-full border px-2.5 py-0.5 text-xs"
                        >
                          {pe.expertise.name}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              );
            })}

            {results.organizations.map((o) => (
              <Link
                key={o.id}
                href={`/organizations/${o.id}`}
                data-testid="result-org"
                className="group bg-card hover:border-turquoise/50 flex flex-col gap-3 rounded-xl border border-border p-5 transition-colors duration-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <OrgMonogram name={o.name} className="h-11 w-11" />
                    <span className="text-[15px] leading-tight font-medium">{o.name}</span>
                  </div>
                  <ArrowUpRight className="text-muted-foreground group-hover:text-turquoise h-4 w-4 shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </div>
                <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm">
                  <span className="text-foreground/80">{TYPE_LABEL[o.type] ?? o.type}</span>
                  <span aria-hidden>·</span>
                  {o.locationType === "LOCAL" ? "Local" : "International"}
                  {o.region ? ` · ${o.region}` : ""}
                </p>
              </Link>
            ))}
          </div>

          {total === 0 && (
            <div
              data-testid="no-results"
              className="border-border rounded-xl border border-dashed py-16 text-center"
            >
              <p className="text-foreground font-medium">No matches</p>
              <p className="text-muted-foreground mt-1 text-sm">
                Try adjusting your filters or broadening the search.
              </p>
            </div>
          )}
        </div>
      )}

      {!active && (
        <div className="border-border text-muted-foreground rounded-xl border border-dashed py-16 text-center text-sm">
          Enter a search or pick filters to explore the directory.
        </div>
      )}
    </div>
  );
}
