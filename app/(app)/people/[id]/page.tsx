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
import { TagManager } from "@/components/directory/TagManager";
import { AccessManager } from "@/components/access/AccessManager";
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
import { Mail, Phone, Link2 } from "lucide-react";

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

  const ctx = await getSessionContext();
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
  const archived = person.deletedAt !== null;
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
          <span>Archived on {fmtDate(person.deletedAt)}. History is preserved.</span>
          {canRemove && (
            <form action={restorePerson.bind(null, person.id)}>
              <button
                type="submit"
                className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
              >
                Restore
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
              {person.locationType === "LOCAL" ? "Local" : "International"}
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
                <Link2 className="h-4 w-4" aria-hidden /> LinkedIn profile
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
              Edit
            </Link>
            <form action={softDeletePerson.bind(null, person.id)}>
              <button
                type="submit"
                className={buttonVariants({ variant: "destructive", className: "rounded-full" })}
              >
                Archive
              </button>
            </form>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: the two separate timelines (never merged) */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section
            data-testid="affiliation-history"
            className="border-l-coral bg-card rounded-xl border border-l-4 p-6"
          >
            <h2 className="xp-serif text-xl font-medium">Affiliation history</h2>
            <p className="text-muted-foreground mt-1 mb-5 text-xs">Career roles over time.</p>
            {affiliations.length === 0 ? (
              <p className="text-muted-foreground text-sm">No affiliations yet.</p>
            ) : (
              <ul className="flex flex-col">
                {affiliations.map((a) => (
                  <li
                    key={a.id}
                    className="border-border flex items-center justify-between gap-3 border-b py-3 first:pt-0 last:border-0 last:pb-0"
                  >
                    <div className="text-sm">
                      <Link
                        href={`/organizations/${a.organizationId}`}
                        className="hover:text-coral-ink font-medium transition-colors"
                      >
                        {a.organization.name}
                      </Link>
                      <span className="text-muted-foreground">
                        {" "}
                        · {a.role} · {fmtDate(a.startDate)} to{" "}
                        {a.endDate ? fmtDate(a.endDate) : "present"}
                      </span>
                    </div>
                    {a.isCurrent ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <Badge className="bg-coral text-ink">Current</Badge>
                        {canEdit && !archived && (
                          <form action={closeAffiliation.bind(null, a.id)}>
                            <button
                              type="submit"
                              className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
                            >
                              Close
                            </button>
                          </form>
                        )}
                      </div>
                    ) : (
                      <Badge variant="secondary" className="shrink-0">
                        Past
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {canEdit && !archived && (
              <div className="border-border mt-5 border-t pt-5">
                <h3 className="mb-3 text-sm font-medium">Add affiliation</h3>
                <AffiliationForm
                  action={addAffiliation.bind(null, person.id)}
                  organizations={organizations}
                />
              </div>
            )}
          </section>

          <section
            data-testid="interaction-history"
            className="border-l-turquoise bg-card rounded-xl border border-l-4 p-6"
          >
            <h2 className="xp-serif text-xl font-medium">QF interaction history</h2>
            <p className="text-muted-foreground mt-1 mb-5 text-xs">
              QF&apos;s own touchpoints, separate from career.
            </p>
            {interactions.length === 0 ? (
              <p className="text-muted-foreground text-sm">No interactions yet.</p>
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
                          Remove
                        </button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {canInteract && !archived && (
              <div className="border-border mt-5 border-t pt-5">
                <h3 className="mb-3 text-sm font-medium">Add interaction</h3>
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
              Contact
            </h2>
            <div className="flex flex-col gap-2.5">
              <p className="flex items-center gap-2.5">
                <Mail className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">{person.primaryEmail ?? "Not set"}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="text-muted-foreground h-4 w-4 shrink-0" aria-hidden />
                {person.phone ?? "Not set"}
              </p>
            </div>
          </section>

          {canEdit && !archived && (
            <section className="bg-card rounded-xl border p-5">
              <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
                Photo &amp; LinkedIn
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
                Bio
              </h2>
              <p className="leading-relaxed whitespace-pre-wrap">{person.bio}</p>
            </section>
          )}

          <section className="bg-card rounded-xl border p-5">
            <h2 className="text-muted-foreground mb-3 text-xs font-semibold tracking-wider uppercase">
              Tags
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
                Access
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
    </div>
  );
}
