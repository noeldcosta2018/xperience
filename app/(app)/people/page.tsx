import Link from "next/link";
import { listPeople } from "@/lib/directory/queries";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Portrait } from "@/components/directory/Portrait";
import { PageHeader } from "@/components/app/PageHeader";
import { getI18n } from "@/lib/i18n/server";

export default async function PeoplePage() {
  const ctx = await getSessionContext();
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  const people = await listPeople(viewer);
  const { t } = await getI18n();
  const canEdit = ctx ? canEditProfiles(ctx.roleName) : false;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("people.title")}
        subtitle={`${people.length} ${t("people.profilesInDirectory")}`}
        action={
          canEdit && (
            <Link href="/people/new" className={buttonVariants({ className: "rounded-full" })}>
              {t("people.addPerson")}
            </Link>
          )
        }
      />

      {people.length === 0 ? (
        <p className="text-muted-foreground">{t("people.noPeopleYet")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {people.map((p) => {
            const current = p.affiliations[0];
            return (
              <li key={p.id}>
                <Link
                  href={`/people/${p.id}`}
                  className="xp-result-card bg-card hover:border-coral/50 flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors duration-200"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Portrait name={p.fullName} gender={p.gender} id={p.id} className="h-10 w-10" />
                    <div className="min-w-0">
                      <div className="truncate font-medium">
                        {p.honorific ? `${p.honorific} ` : ""}
                        {p.fullName}
                      </div>
                      {current && (
                        <div className="text-muted-foreground truncate text-sm">
                          {current.role} · {current.organization.name}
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
          })}
        </ul>
      )}
    </div>
  );
}
