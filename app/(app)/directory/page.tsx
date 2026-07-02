import Link from "next/link";
import { parseSearchParams, hasActiveFilters } from "@/lib/search/params";
import { searchDirectory } from "@/lib/search/query";
import { listExpertise, listTagCategoriesWithTags } from "@/lib/directory/queries";
import { SearchControls } from "@/components/search/SearchControls";
import { Badge } from "@/components/ui/badge";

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
    listTagCategoriesWithTags(),
    active ? searchDirectory(filters) : Promise.resolve(null),
  ]);

  const total = results ? results.counts.people + results.counts.organizations : 0;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Directory</h1>

      <SearchControls filters={filters} expertise={expertise} tagCategories={tagCategories} />

      {results && (
        <div data-testid="search-results" className="flex flex-col gap-3">
          <p className="text-muted-foreground text-sm" data-testid="result-count">
            {total} result{total === 1 ? "" : "s"}
          </p>

          {results.people.map((p) => {
            const current = p.affiliations[0];
            return (
              <Link
                key={p.id}
                href={`/people/${p.id}`}
                data-testid="result-person"
                className="bg-card hover:border-primary/40 rounded-lg border p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">
                    {p.honorific ? `${p.honorific} ` : ""}
                    {p.fullName}
                  </span>
                  <Badge variant="secondary">Person</Badge>
                </div>
                <p className="text-muted-foreground mt-1 text-sm">
                  {p.locationType === "LOCAL" ? "Local" : "International"}
                  {p.region ? ` · ${p.region}` : ""}
                  {current ? ` · ${current.role} at ${current.organization.name}` : ""}
                </p>
                {p.expertise.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {p.expertise.map((pe) => (
                      <Badge key={pe.id} variant="outline">
                        {pe.expertise.name}
                      </Badge>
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
              className="bg-card hover:border-primary/40 rounded-lg border p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{o.name}</span>
                <div className="flex gap-2">
                  <Badge variant="outline">{TYPE_LABEL[o.type] ?? o.type}</Badge>
                  <Badge variant="secondary">
                    {o.locationType === "LOCAL" ? "Local" : "International"}
                  </Badge>
                </div>
              </div>
              {o.region && <p className="text-muted-foreground mt-1 text-sm">{o.region}</p>}
            </Link>
          ))}

          {total === 0 && (
            <p className="text-muted-foreground" data-testid="no-results">
              No matches. Try adjusting your filters.
            </p>
          )}
        </div>
      )}

      {!active && (
        <p className="text-muted-foreground text-sm">
          Enter a search or pick filters to explore the directory.
        </p>
      )}
    </div>
  );
}
