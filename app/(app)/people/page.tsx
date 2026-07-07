import Link from "next/link";
import { listPeopleUnified } from "@/lib/directory/queries";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { requestExpert } from "@/lib/requests/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Portrait } from "@/components/directory/Portrait";
import { PageHeader } from "@/components/app/PageHeader";
import { getI18n } from "@/lib/i18n/server";

export const metadata = { title: "People · Xperience" };

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const ctx = await getSessionContext();
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const people = await listPeopleUnified(viewer, query);
  const { t } = await getI18n();
  const canEdit = ctx ? canEditProfiles(ctx.roleName) : false;
  // The super admin sees and assigns everything, so it never "requests".
  const canRequest = ctx ? ctx.roleName !== "SUPER_ADMIN" : false;

  const visibleCount = people.filter((p) => p.visible).length;
  const restCount = people.length - visibleCount;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("people.title")}
        subtitle={
          canRequest
            ? `${visibleCount} ${t("people.inYourDirectory")} · ${restCount} ${t("people.moreToRequest")}`
            : `${people.length} ${t("people.profilesInDirectory")}`
        }
        action={
          canEdit && (
            <Link href="/people/new" className={buttonVariants({ className: "rounded-full" })}>
              {t("people.addPerson")}
            </Link>
          )
        }
      />

      <form method="GET" className="flex flex-wrap items-center gap-2">
        <Input
          name="q"
          defaultValue={query}
          placeholder={t("people.searchPlaceholder")}
          className="h-10 max-w-md"
        />
        <Button type="submit" variant="outline">
          {t("people.search")}
        </Button>
        {query && (
          <Link href="/people" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            {t("people.clear")}
          </Link>
        )}
      </form>

      {people.length === 0 ? (
        <p className="text-muted-foreground border-border rounded-xl border border-dashed py-16 text-center text-sm">
          {t("people.noPeopleYet")}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {people.map((p) => {
            const name = `${p.honorific ? `${p.honorific} ` : ""}${p.fullName}`;

            // Entitled: full card that opens the profile.
            if (p.visible) {
              return (
                <li key={p.id}>
                  <Link
                    href={`/people/${p.id}`}
                    data-testid="person-card"
                    className="xp-result-card bg-card hover:border-coral/50 flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors duration-200"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Portrait name={p.fullName} gender={p.gender} id={p.id} className="h-10 w-10" />
                      <div className="min-w-0">
                        <div className="truncate font-medium">{name}</div>
                        {p.current && (
                          <div className="text-muted-foreground truncate text-sm">
                            {p.current.role} · {p.current.org}
                          </div>
                        )}
                      </div>
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      {p.locationType === "LOCAL" ? t("people.local") : t("people.international")}
                    </Badge>
                  </Link>
                </li>
              );
            }

            // Not entitled: limited card (the old catalogue behaviour) with a
            // request-access action. No profile link, no contact or history.
            return (
              <li
                key={p.id}
                data-testid="person-card"
                className="bg-card border-border/70 flex flex-col gap-3 rounded-xl border border-dashed p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{name}</div>
                    <div className="text-muted-foreground mt-0.5 text-sm">
                      {p.locationType === "LOCAL" ? t("people.local") : t("people.international")}
                      {p.region ? ` · ${p.region}` : ""}
                    </div>
                  </div>
                  <Badge variant="outline" className="text-muted-foreground shrink-0">
                    {t("people.restricted")}
                  </Badge>
                </div>
                {p.expertise.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {p.expertise.slice(0, 4).map((x) => (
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
                  {p.requested ? (
                    <Badge variant="outline" data-testid="state-requested">
                      {t("people.requested")}
                    </Badge>
                  ) : canRequest ? (
                    <form action={requestExpert.bind(null, p.id)}>
                      <Button type="submit" variant="outline" size="sm" data-testid="request-expert">
                        {t("people.requestAccess")}
                      </Button>
                    </form>
                  ) : (
                    <span className="text-muted-foreground text-xs">{t("people.notLinked")}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
