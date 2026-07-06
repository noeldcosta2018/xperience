import Link from "next/link";
import { listOrganizations } from "@/lib/directory/queries";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/PageHeader";
import { OrgMonogram } from "@/components/directory/OrgMonogram";
import { getI18n } from "@/lib/i18n/server";

export default async function OrganizationsPage() {
  const [orgs, ctx, { t }] = await Promise.all([
    listOrganizations(),
    getSessionContext(),
    getI18n(),
  ]);
  const canEdit = ctx ? canEditProfiles(ctx.roleName) : false;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("org.listTitle")}
        subtitle={`${orgs.length} ${t("org.listSubtitle")}`}
        action={
          canEdit && (
            <Link href="/organizations/new" className={buttonVariants({ className: "rounded-full" })}>
              {t("org.add")}
            </Link>
          )
        }
      />

      {orgs.length === 0 ? (
        <p className="text-muted-foreground">{t("org.empty")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {orgs.map((o) => (
            <li key={o.id}>
              <Link
                href={`/organizations/${o.id}`}
                className="xp-result-card bg-card hover:border-turquoise/50 flex items-center gap-3 rounded-xl border p-4 transition-colors duration-200"
              >
                <OrgMonogram name={o.name} className="h-11 w-11" />
                <div className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{o.name}</span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge variant="outline">{t(`org.type.${o.type}`)}</Badge>
                    <Badge variant="secondary">
                      {o.locationType === "LOCAL" ? t("org.local") : t("org.international")}
                    </Badge>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
