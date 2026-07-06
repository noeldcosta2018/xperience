import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listCatalog } from "@/lib/requests/queries";
import { requestExpert } from "@/lib/requests/actions";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Expert catalogue · Xperience" };

export default async function CatalogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await getSessionContext();
  if (!ctx) redirect("/login");
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const entries = await listCatalog(ctx.qfEntityId, query);
  // The super admin assigns and approves rather than requests.
  const canRequest = ctx.roleName !== "SUPER_ADMIN";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Expert catalogue"
        subtitle="Browse every expert by name, region, and expertise, and request the ones your entity needs. The full profile, contact, and history unlock once Qatar Foundation approves the request."
      />

      <form method="GET" className="flex flex-wrap items-center gap-2">
        <Input
          name="q"
          defaultValue={query}
          placeholder="Search name, region, expertise, or skill"
          className="h-10 max-w-md"
        />
        <Button type="submit" variant="outline">Search</Button>
        {query && (
          <a href="/catalog" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Clear
          </a>
        )}
      </form>

      {entries.length === 0 ? (
        <p className="text-muted-foreground border-border rounded-xl border border-dashed py-16 text-center text-sm">
          No experts match that search.
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((e) => (
            <li
              key={e.id}
              data-testid="catalog-card"
              className="bg-card border-border flex flex-col gap-3 rounded-xl border p-5"
            >
              <div>
                <p className="text-[15px] leading-tight font-medium">
                  {e.honorific ? `${e.honorific} ` : ""}
                  {e.fullName}
                </p>
                <p className="text-muted-foreground mt-1 text-sm">
                  {e.locationType === "LOCAL" ? "Local" : "International"}
                  {e.region ? ` · ${e.region}` : ""}
                </p>
              </div>
              {e.expertise.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {e.expertise.slice(0, 4).map((x) => (
                    <span
                      key={x}
                      className="border-border text-muted-foreground rounded-full border px-2.5 py-0.5 text-xs"
                    >
                      {x}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-auto pt-1">
                {e.linked ? (
                  <Badge variant="secondary" data-testid="state-linked">In your entity</Badge>
                ) : e.requested ? (
                  <Badge variant="outline" data-testid="state-requested">Requested</Badge>
                ) : canRequest ? (
                  <form action={requestExpert.bind(null, e.id)}>
                    <Button type="submit" variant="outline" size="sm" data-testid="request-expert">
                      Request access
                    </Button>
                  </form>
                ) : (
                  <span className="text-muted-foreground text-xs">Not linked</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
