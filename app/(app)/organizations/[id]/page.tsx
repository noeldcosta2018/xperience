import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getOrganization,
  listActiveTagsGrouped,
  listInitiativeTags,
  listEntities,
} from "@/lib/directory/queries";
import { getSessionContext } from "@/lib/auth/session";
import {
  canContribute,
  canEditProfile,
  canManageGrants,
  resolveResourceLevel,
} from "@/lib/access/policy";
import { TagManager } from "@/components/directory/TagManager";
import { AccessManager } from "@/components/access/AccessManager";
import {
  addInteraction,
  restoreOrganization,
  softDeleteOrganization,
  softDeleteInteraction,
} from "@/lib/directory/actions";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InteractionForm } from "@/components/directory/InteractionForm";
import { OrgMonogram } from "@/components/directory/OrgMonogram";
import { Portrait } from "@/components/directory/Portrait";
import { Globe, Mail } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";

function fmtDate(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

export default async function OrganizationProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getSessionContext();
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  const data = await getOrganization(id, viewer);
  if (!data) notFound();
  const { organization, affiliations, interactions, tags, grants } = data;

  const { t } = await getI18n();
  const level = ctx
    ? resolveResourceLevel(
        { roleName: ctx.roleName, userEntityId: ctx.qfEntityId, userId: ctx.userId },
        { ownerEntityId: organization.ownerEntityId, grants },
      )
    : "VIEW";
  const canEdit = ctx ? canEditProfile(ctx.roleName, level) : false;
  const canInteract = ctx ? canContribute(ctx.roleName, level) : false;
  const canRemove = canEdit;
  const canTag = canInteract;
  const canGrant = ctx ? canManageGrants(ctx.roleName, level) : false;
  const archived = organization.deletedAt !== null;
  const [tagOptions, initiativeTags, entities] = await Promise.all([
    canTag && !archived ? listActiveTagsGrouped() : Promise.resolve([]),
    canInteract && !archived ? listInitiativeTags() : Promise.resolve([]),
    canGrant ? listEntities() : Promise.resolve([]),
  ]);

  return (
    <div className="flex flex-col gap-8">
      {archived && (
        <div
          data-testid="archived-banner"
          className="bg-muted text-muted-foreground flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm"
        >
          <span>
            {t("org.archivedOn")} {fmtDate(organization.deletedAt)}. {t("org.historyPreserved")}
          </span>
          {canRemove && (
            <form action={restoreOrganization.bind(null, organization.id)}>
              <button
                type="submit"
                className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
              >
                {t("org.restore")}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Header */}
      <div className="xp-grid border-border relative -mx-6 -mt-6 flex flex-wrap items-start justify-between gap-5 border-b px-6 pt-10 pb-8">
        <div className="flex items-start gap-5">
          <OrgMonogram name={organization.name} className="h-20 w-20 rounded-xl text-lg" />
          <div>
            <h1
              className="xp-serif text-3xl font-medium tracking-tight text-balance"
              data-testid="org-name"
            >
              {organization.name}
            </h1>
            <p className="text-muted-foreground mt-2 flex flex-wrap items-center gap-2 text-sm">
              <Badge variant="outline">{t(`org.type.${organization.type}`)}</Badge>
              <span>
                {organization.locationType === "LOCAL" ? t("org.local") : t("org.international")}
              </span>
              {organization.country && <span>· {organization.country}</span>}
              {organization.region && <span>· {organization.region}</span>}
              {organization.website && (
                <a
                  href={organization.website}
                  className="text-coral-ink inline-flex items-center gap-1 hover:underline"
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden /> {t("org.website")}
                </a>
              )}
            </p>
          </div>
        </div>
        {canEdit && !archived && (
          <div className="flex gap-2">
            <Link
              href={`/organizations/${organization.id}/edit`}
              className={buttonVariants({ variant: "outline", className: "rounded-full" })}
            >
              {t("org.edit")}
            </Link>
            <form action={softDeleteOrganization.bind(null, organization.id)}>
              <button
                type="submit"
                className={buttonVariants({ variant: "destructive", className: "rounded-full" })}
              >
                {t("org.archive")}
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: institutional memory + QF touchpoints */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section
            data-testid="affiliated-people"
            className="border-s-coral bg-card rounded-xl border border-s-4 p-6"
          >
            <h2 className="xp-serif text-xl font-medium">{t("org.affiliatedPeople")}</h2>
            <p className="text-muted-foreground mt-1 mb-5 text-xs">
              {t("org.affiliatedPeopleNote")}
            </p>
            {affiliations.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("org.noAffiliations")}</p>
            ) : (
              <ul className="flex flex-col">
                {affiliations.map((a) => (
                  <li
                    key={a.id}
                    className="border-border flex items-center justify-between gap-3 border-b py-3 first:pt-0 last:border-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Portrait
                        name={a.person.fullName}
                        gender={a.person.gender}
                        id={a.person.id}
                        className="h-9 w-9"
                      />
                      <div className="min-w-0 text-sm">
                        <Link
                          href={`/people/${a.personId}`}
                          className="hover:text-coral-ink font-medium transition-colors"
                        >
                          {a.person.fullName}
                        </Link>
                        <div className="text-muted-foreground truncate text-xs">
                          {a.role} · {fmtDate(a.startDate)} {t("org.to")}{" "}
                          {a.endDate ? fmtDate(a.endDate) : t("org.present")}
                        </div>
                      </div>
                    </div>
                    {a.isCurrent ? (
                      <Badge className="bg-coral text-ink shrink-0">{t("org.current")}</Badge>
                    ) : (
                      <Badge variant="secondary" className="shrink-0">
                        {t("org.past")}
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            data-testid="org-interaction-history"
            className="border-s-turquoise bg-card rounded-xl border border-s-4 p-6"
          >
            <h2 className="xp-serif text-xl font-medium">{t("org.interactionHistory")}</h2>
            <p className="text-muted-foreground mt-1 mb-5 text-xs">
              {t("org.interactionHistoryNote")}
            </p>
            {interactions.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("org.noInteractions")}</p>
            ) : (
              <ul className="flex flex-col">
                {interactions.map((i) => (
                  <li
                    key={i.id}
                    className="border-border flex items-center justify-between gap-3 border-b py-3 first:pt-0 last:border-0 last:pb-0"
                  >
                    <div className="text-sm">
                      <Badge variant="outline" className="border-turquoise/40 text-turquoise-ink">
                        {i.type}
                      </Badge>{" "}
                      <span className="font-medium">{i.title}</span>
                      <span className="text-muted-foreground"> · {fmtDate(i.startDate)}</span>
                    </div>
                    {canRemove && !archived && (
                      <form action={softDeleteInteraction.bind(null, i.id)}>
                        <button
                          type="submit"
                          className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
                        >
                          {t("org.remove")}
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {canInteract && !archived && (
              <div className="border-border mt-5 border-t pt-5">
                <h3 className="mb-3 text-sm font-medium">{t("org.addInteraction")}</h3>
                <InteractionForm
                  action={addInteraction}
                  subjectType="ORGANIZATION"
                  subjectId={organization.id}
                  initiativeTags={initiativeTags}
                />
              </div>
            )}
          </section>
        </div>

        {/* Right sidebar */}
        <aside className="flex flex-col gap-6">
          {organization.description && (
            <section className="bg-card rounded-xl border p-5 text-sm">
              <h2 className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                {t("org.description")}
              </h2>
              <p className="leading-relaxed whitespace-pre-wrap">{organization.description}</p>
            </section>
          )}

          <section className="bg-card rounded-xl border p-5 text-sm">
            <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
              {t("org.primaryContact")}
            </h2>
            <p className="flex items-center gap-2.5">
              <Mail className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">{organization.primaryContact ?? t("org.notSet")}</span>
            </p>
          </section>

          <section className="bg-card rounded-xl border p-5">
            <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
              {t("org.tags")}
            </h2>
            <TagManager
              subjectType="ORGANIZATION"
              subjectId={organization.id}
              assigned={tags}
              options={tagOptions}
              canManage={canTag && !archived}
            />
          </section>

          {canGrant && (
            <section className="bg-card rounded-xl border p-5">
              <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                {t("org.access")}
              </h2>
              <AccessManager
                resourceType="ORGANIZATION"
                resourceId={organization.id}
                ownerEntityId={organization.ownerEntityId}
                grants={grants}
                entities={entities}
              />
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
