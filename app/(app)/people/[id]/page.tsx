import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getPerson,
  listOrganizationsForPicker,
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
import { canSeePerson } from "@/lib/access/visibility";
import { TagManager } from "@/components/directory/TagManager";
import { AccessManager } from "@/components/access/AccessManager";
import { EntityLinksManager } from "@/components/access/EntityLinksManager";
import { Portrait } from "@/components/directory/Portrait";
import { ResumeSection } from "@/components/directory/ResumeSection";
import {
  addAffiliation,
  addInteraction,
  closeAffiliation,
  restorePerson,
  softDeletePerson,
  softDeleteInteraction,
} from "@/lib/directory/actions";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AffiliationForm } from "@/components/directory/AffiliationForm";
import { InteractionForm } from "@/components/directory/InteractionForm";
import { ProfileMediaEditor } from "@/components/directory/ProfileMediaEditor";
import { ContactActions } from "@/components/directory/ContactActions";
import { ValidationBadge } from "@/components/validation/ValidationBadge";
import { validateProfile, flagProfile } from "@/lib/validation/actions";
import { getEntityName } from "@/lib/validation/queries";
import { getProjectsForPerson } from "@/lib/projects/queries";
import { getTasksForSubject } from "@/lib/tasks/queries";
import { canValidateProfiles } from "@/lib/access/can";
import { Mail, Phone, Link2 } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";

function fmtDate(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

export default async function PersonProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getPerson(id);
  if (!data) notFound();
  const { person, affiliations, interactions, tags, grants } = data;

  const { t } = await getI18n();
  const ctx = await getSessionContext();
  // Entity-scoped visibility: an expert only shows for a linked entity (or a
  // grant, or SUPER_ADMIN). Hidden experts 404 rather than leak their existence.
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  if (!(await canSeePerson(viewer, id))) notFound();
  const level = ctx
    ? resolveResourceLevel(
        { roleName: ctx.roleName, userEntityId: ctx.qfEntityId, userId: ctx.userId },
        { ownerEntityId: person.ownerEntityId, grants },
      )
    : "VIEW";
  const canEdit = ctx ? canEditProfile(ctx.roleName, level) : false;
  const canInteract = ctx ? canContribute(ctx.roleName, level) : false;
  const canRemove = canEdit;
  const canTag = canInteract;
  const canGrant = ctx ? canManageGrants(ctx.roleName, level) : false;
  const canValidate = ctx ? canValidateProfiles(ctx.roleName) : false;
  const archived = person.deletedAt !== null;
  const validatorEntity = await getEntityName(person.validatedByEntityId);
  const [personProjects, relatedTasks] = await Promise.all([
    getProjectsForPerson(person.id),
    getTasksForSubject("PERSON", person.id),
  ]);
  const valLabels = {
    VERIFIED: t("validation.status.VERIFIED"),
    NEEDS_UPDATE: t("validation.status.NEEDS_UPDATE"),
    UNVERIFIED: t("validation.status.UNVERIFIED"),
  } as const;
  const valNote =
    person.validationStatus === "VERIFIED"
      ? `${t("validation.verifiedBy")} ${validatorEntity ?? ""} ${t("validation.on")} ${fmtDate(person.validatedAt)}`
      : person.validationStatus === "NEEDS_UPDATE"
        ? t("validation.needsUpdateNote")
        : t("validation.unverifiedNote");
  const [organizations, tagOptions, initiativeTags, entities] = await Promise.all([
    canEdit && !archived ? listOrganizationsForPicker() : Promise.resolve([]),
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
            {t("people.archivedOn")} {fmtDate(person.deletedAt)}. {t("people.historyPreserved")}
          </span>
          {canRemove && (
            <form action={restorePerson.bind(null, person.id)}>
              <button
                type="submit"
                className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
              >
                {t("people.restore")}
              </button>
            </form>
          )}
        </div>
      )}

      {/* Header */}
      <div className="xp-grid border-border relative -mx-6 -mt-6 flex flex-wrap items-start justify-between gap-5 border-b px-6 pt-10 pb-8">
        <div className="flex items-start gap-5">
          <Portrait
            name={person.fullName}
            gender={person.gender}
            id={person.id}
            photoUrl={person.photoUrl}
            className="ring-border h-20 w-20 ring-1"
          />
          <div>
            <h1
              className="xp-serif text-3xl font-medium tracking-tight text-balance"
              data-testid="person-name"
            >
              {person.honorific ? `${person.honorific} ` : ""}
              {person.fullName}
            </h1>
            <p className="text-muted-foreground mt-1.5 text-sm">
              {person.locationType === "LOCAL" ? t("people.local") : t("people.international")}
              {person.country ? ` · ${person.country}` : ""}
              {person.region ? ` · ${person.region}` : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {person.expertise.map((pe) => (
                <span
                  key={pe.id}
                  className="border-border text-muted-foreground rounded-full border px-2.5 py-0.5 text-xs"
                >
                  {pe.expertise.name}
                </span>
              ))}
            </div>
            {person.linkedinUrl && (
              <a
                href={person.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-turquoise-ink mt-3 inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
              >
                <Link2 className="h-4 w-4" aria-hidden /> {t("people.linkedinProfile")}
              </a>
            )}
          </div>
        </div>
        {canEdit && !archived && (
          <div className="flex gap-2">
            <Link
              href={`/people/${person.id}/edit`}
              className={buttonVariants({ variant: "outline", className: "rounded-full" })}
            >
              {t("people.edit")}
            </Link>
            <form action={softDeletePerson.bind(null, person.id)}>
              <button
                type="submit"
                className={buttonVariants({ variant: "destructive", className: "rounded-full" })}
              >
                {t("people.archive")}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Entity validation (R3): status, attribution, and confirm / flag controls */}
      {!archived && (
        <div className="border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <ValidationBadge status={person.validationStatus} labels={valLabels} />
            <span className="text-muted-foreground text-xs">{valNote}</span>
          </div>
          {canValidate && (
            <div className="flex gap-2">
              {person.validationStatus !== "VERIFIED" && (
                <form action={validateProfile.bind(null, person.id)}>
                  <button
                    type="submit"
                    className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
                  >
                    {t("validation.verify")}
                  </button>
                </form>
              )}
              {person.validationStatus !== "NEEDS_UPDATE" && (
                <form action={flagProfile.bind(null, person.id)}>
                  <button
                    type="submit"
                    className={buttonVariants({ variant: "ghost", size: "sm", className: "rounded-full" })}
                  >
                    {t("validation.flag")}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: the two separate timelines (never merged) */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section data-testid="affiliation-history" className="bg-card rounded-xl border p-6">
            <h2 className="xp-serif text-xl font-medium">{t("people.affiliationHistory")}</h2>
            <p className="text-muted-foreground mt-1 mb-4 text-xs">{t("people.careerRolesOverTime")}</p>
            {affiliations.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("people.noAffiliationsYet")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground border-border border-b text-start text-[11px] tracking-wider uppercase">
                      <th className="py-2.5 pe-3 font-medium">{t("people.colOrganization")}</th>
                      <th className="hidden px-3 py-2.5 font-medium sm:table-cell">{t("people.colRole")}</th>
                      <th className="px-3 py-2.5 font-medium">{t("people.colPeriod")}</th>
                      <th className="py-2.5 ps-3 text-end font-medium">{t("people.colStatus")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {affiliations.map((a) => (
                      <tr key={a.id} className="border-border/60 border-b last:border-0">
                        <td className="py-3 pe-3 align-middle">
                          <Link
                            href={`/organizations/${a.organizationId}`}
                            className="hover:text-coral-ink font-medium transition-colors"
                          >
                            {a.organization.name}
                          </Link>
                          <span className="text-muted-foreground block text-xs sm:hidden">{a.role}</span>
                        </td>
                        <td className="text-muted-foreground hidden px-3 py-3 align-middle sm:table-cell">
                          {a.role}
                        </td>
                        <td className="text-muted-foreground px-3 py-3 align-middle whitespace-nowrap tabular-nums">
                          {fmtDate(a.startDate)} {t("people.periodTo")}{" "}
                          {a.endDate ? fmtDate(a.endDate) : t("people.present")}
                        </td>
                        <td className="py-3 ps-3 text-end align-middle">
                          <span className="inline-flex items-center gap-2">
                            {a.isCurrent ? (
                              <Badge className="bg-coral text-white">{t("people.statusCurrent")}</Badge>
                            ) : (
                              <Badge variant="secondary">{t("people.statusPast")}</Badge>
                            )}
                            {a.isCurrent && canEdit && !archived && (
                              <form action={closeAffiliation.bind(null, a.id)}>
                                <button
                                  type="submit"
                                  className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
                                >
                                  {t("people.close")}
                                </button>
                              </form>
                            )}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {canEdit && !archived && (
              <div className="border-border mt-5 border-t pt-5">
                <h3 className="mb-3 text-sm font-medium">{t("people.addAffiliation")}</h3>
                <AffiliationForm
                  action={addAffiliation.bind(null, person.id)}
                  organizations={organizations}
                />
              </div>
            )}
          </section>

          <section data-testid="interaction-history" className="bg-card rounded-xl border p-6">
            <h2 className="xp-serif text-xl font-medium">{t("people.interactionHistory")}</h2>
            <p className="text-muted-foreground mt-1 mb-4 text-xs">
              {t("people.touchpointsHelper")}
            </p>
            {interactions.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("people.noInteractionsYet")}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground border-border border-b text-start text-[11px] tracking-wider uppercase">
                      <th className="py-2.5 pe-3 font-medium">{t("people.colType")}</th>
                      <th className="px-3 py-2.5 font-medium">{t("people.colEngagement")}</th>
                      <th className="px-3 py-2.5 font-medium">{t("people.colDate")}</th>
                      {canRemove && !archived && <th className="py-2.5 ps-3" />}
                    </tr>
                  </thead>
                  <tbody>
                    {interactions.map((i) => (
                      <tr key={i.id} className="border-border/60 border-b last:border-0">
                        <td className="py-3 pe-3 align-middle">
                          <Badge variant="outline" className="border-turquoise/40 text-turquoise-ink">
                            {i.type}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 align-middle font-medium">{i.title}</td>
                        <td className="text-muted-foreground px-3 py-3 align-middle whitespace-nowrap tabular-nums">
                          {fmtDate(i.startDate)}
                        </td>
                        {canRemove && !archived && (
                          <td className="py-3 ps-3 text-end align-middle">
                            <form action={softDeleteInteraction.bind(null, i.id)}>
                              <button
                                type="submit"
                                className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
                              >
                                {t("people.remove")}
                              </button>
                            </form>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {canInteract && !archived && (
              <div className="border-border mt-5 border-t pt-5">
                <h3 className="mb-3 text-sm font-medium">{t("people.addInteraction")}</h3>
                <InteractionForm
                  action={addInteraction}
                  subjectType="PERSON"
                  subjectId={person.id}
                  initiativeTags={initiativeTags}
                />
              </div>
            )}
          </section>

          {/* Resume: stored professional history, after the two timelines */}
          <ResumeSection
            personId={person.id}
            resume={person.resume}
            canEdit={canEdit && !archived}
          />
        </div>

        {/* Right sidebar */}
        <aside className="flex flex-col gap-6">
          <section className="bg-card rounded-xl border p-5 text-sm">
            <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
              {t("people.contact")}
            </h2>
            <div className="flex flex-col gap-2.5">
              <p className="flex items-center gap-2.5">
                <Mail className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">{person.primaryEmail ?? t("people.notSet")}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
                {person.phone ?? t("people.notSet")}
              </p>
            </div>
            {(person.primaryEmail || person.phone || person.linkedinUrl) && (
              <div className="border-border mt-4 border-t pt-4">
                <h3 className="text-muted-foreground mb-2.5 text-[11px] font-semibold tracking-wider uppercase">
                  {t("people.reachOut")}
                </h3>
                <ContactActions
                  email={person.primaryEmail}
                  phone={person.phone}
                  linkedinUrl={person.linkedinUrl}
                />
              </div>
            )}
          </section>

          {person.inferredSkills.length > 0 && (
            <section data-testid="inferred-skills" className="bg-card rounded-xl border p-5">
              <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                {t("people.inferredSkills")}
              </h2>
              <p className="text-muted-foreground/70 mt-1 mb-4 text-[11px] leading-relaxed">
                {t("people.inferredSkillsHint")}
              </p>
              <ul className="flex flex-col gap-3">
                {person.inferredSkills.map((s) => (
                  <li key={s.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm leading-tight">{s.name}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">{s.confidence}%</span>
                    </div>
                    <div className="bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full">
                      <div
                        className="bg-coral h-full rounded-full"
                        style={{ width: `${s.confidence}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {canEdit && !archived && (
            <section className="bg-card rounded-xl border p-5">
              <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                {t("people.photoAndLinkedin")}
              </h2>
              <ProfileMediaEditor
                personId={person.id}
                name={person.fullName}
                currentPhotoUrl={person.photoUrl}
                currentLinkedinUrl={person.linkedinUrl}
              />
            </section>
          )}

          {person.bio && (
            <section className="bg-card rounded-xl border p-5 text-sm">
              <h2 className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
                {t("people.bio")}
              </h2>
              <p className="leading-relaxed whitespace-pre-wrap">{person.bio}</p>
            </section>
          )}

          <section className="bg-card rounded-xl border p-5">
            <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
              {t("people.tags")}
            </h2>
            <TagManager
              subjectType="PERSON"
              subjectId={person.id}
              assigned={tags}
              options={tagOptions}
              canManage={canTag && !archived}
            />
          </section>

          {canGrant && (
            <section className="bg-card rounded-xl border p-5">
              <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                {t("people.entities")}
              </h2>
              <EntityLinksManager
                personId={person.id}
                linked={person.entityLinks.map((l) => l.entity)}
                entities={entities}
                canManage={canGrant}
              />
            </section>
          )}

          {canGrant && (
            <section className="bg-card rounded-xl border p-5">
              <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                {t("people.access")}
              </h2>
              <AccessManager
                resourceType="PERSON"
                resourceId={person.id}
                ownerEntityId={person.ownerEntityId}
                grants={grants}
                entities={entities}
              />
            </section>
          )}
        </aside>
      </div>

      {/* Projects + cross-entity tasks (R1 Data + P2.4) */}
      {(personProjects.length > 0 || relatedTasks.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {personProjects.length > 0 && (
            <section className="bg-card rounded-xl border p-6">
              <h2 className="xp-serif text-xl font-medium">{t("proj.onProfile")}</h2>
              <div className="mt-4 flex flex-col gap-2">
                {personProjects.map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="border-border/60 hover:border-coral/40 flex items-center justify-between gap-3 rounded-lg border p-3 text-sm transition-colors"
                  >
                    <div>
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted-foreground block text-xs">
                        {p.role || t("proj.roleUnset")} · {p.entityName}
                      </span>
                    </div>
                    <Badge className="bg-muted text-muted-foreground shrink-0">
                      {t(`proj.status.${p.status}`)}
                    </Badge>
                  </Link>
                ))}
              </div>
            </section>
          )}
          {relatedTasks.length > 0 && (
            <section className="bg-card rounded-xl border p-6">
              <h2 className="xp-serif text-xl font-medium">{t("people.relatedTasks")}</h2>
              <p className="text-muted-foreground mt-1 mb-4 text-xs">{t("people.relatedTasksHint")}</p>
              <div className="flex flex-col gap-2">
                {relatedTasks.map((tk) => (
                  <div
                    key={tk.id}
                    className="border-border/60 flex items-center justify-between gap-3 rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <span className="font-medium">{tk.title}</span>
                      <span className="text-muted-foreground block text-xs">
                        {tk.entityName}
                        {tk.assigneeName ? ` · ${tk.assigneeName}` : ""}
                      </span>
                    </div>
                    <Badge className="bg-muted text-muted-foreground shrink-0">
                      {t(`tasks.status${tk.status}`)}
                    </Badge>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
