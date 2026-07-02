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
    <div className="flex flex-col gap-6">
      {archived && (
        <div
          data-testid="archived-banner"
          className="bg-muted text-muted-foreground flex items-center justify-between rounded-lg border p-3 text-sm"
        >
          <span>Archived on {fmtDate(person.deletedAt)}. History is preserved.</span>
          {canRemove && (
            <form action={restorePerson.bind(null, person.id)}>
              <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Restore
              </button>
            </form>
          )}
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <Portrait
            name={person.fullName}
            gender={person.gender}
            id={person.id}
            className="h-16 w-16"
          />
          <div>
          <h1 className="text-2xl font-semibold" data-testid="person-name">
            {person.honorific ? `${person.honorific} ` : ""}
            {person.fullName}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {person.locationType === "LOCAL" ? "Local" : "International"}
            {person.country ? ` · ${person.country}` : ""}
            {person.region ? ` · ${person.region}` : ""}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {person.expertise.map((pe) => (
              <Badge key={pe.id} variant="secondary">
                {pe.expertise.name}
              </Badge>
            ))}
          </div>
          </div>
        </div>
        {canEdit && !archived && (
          <div className="flex gap-2">
            <Link href={`/people/${person.id}/edit`} className={buttonVariants({ variant: "outline" })}>
              Edit
            </Link>
            <form action={softDeletePerson.bind(null, person.id)}>
              <button type="submit" className={buttonVariants({ variant: "destructive" })}>
                Archive
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Contact (sensitive, not gated in v1) */}
      <section className="bg-card rounded-lg border p-5 text-sm">
        <h2 className="mb-3 text-xs font-semibold tracking-wide uppercase">Contact</h2>
        <p>Email: {person.primaryEmail ?? "—"}</p>
        <p>Phone: {person.phone ?? "—"}</p>
      </section>

      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-3 text-xs font-semibold tracking-wide uppercase">Tags</h2>
        <TagManager
          subjectType="PERSON"
          subjectId={person.id}
          assigned={tags}
          options={tagOptions}
          canManage={canTag && !archived}
        />
      </section>

      {canGrant && (
        <section className="bg-card rounded-lg border p-5">
          <h2 className="mb-3 text-xs font-semibold tracking-wide uppercase">Access</h2>
          <AccessManager
            resourceType="PERSON"
            resourceId={person.id}
            ownerEntityId={person.ownerEntityId}
            grants={grants}
            entities={entities}
          />
        </section>
      )}

      {person.bio && (
        <section className="bg-card rounded-lg border p-5 text-sm">
          <h2 className="mb-2 text-xs font-semibold tracking-wide uppercase">Bio</h2>
          <p className="whitespace-pre-wrap">{person.bio}</p>
        </section>
      )}

      {/* TWO SEPARATE TIMELINES — never merged. */}
      <section
        data-testid="affiliation-history"
        className="rounded-lg border border-l-4 border-l-primary bg-card p-5"
      >
        <h2 className="mb-3 text-lg font-semibold">Affiliation history</h2>
        <p className="text-muted-foreground mb-4 text-xs">Career roles over time.</p>
        {affiliations.length === 0 ? (
          <p className="text-muted-foreground text-sm">No affiliations yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {affiliations.map((a) => (
              <li key={a.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                <div className="text-sm">
                  <Link href={`/organizations/${a.organizationId}`} className="font-medium hover:underline">
                    {a.organization.name}
                  </Link>
                  <span className="text-muted-foreground">
                    {" "}
                    — {a.role} · {fmtDate(a.startDate)} to {a.endDate ? fmtDate(a.endDate) : "present"}
                  </span>
                </div>
                {a.isCurrent ? (
                  <div className="flex items-center gap-2">
                    <Badge className="bg-primary text-primary-foreground">Current</Badge>
                    {canEdit && !archived && (
                      <form action={closeAffiliation.bind(null, a.id)}>
                        <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>
                          Close
                        </button>
                      </form>
                    )}
                  </div>
                ) : (
                  <Badge variant="secondary">Past</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
        {canEdit && !archived && (
          <div className="mt-5 border-t pt-4">
            <h3 className="mb-3 text-sm font-medium">Add affiliation</h3>
            <AffiliationForm action={addAffiliation.bind(null, person.id)} organizations={organizations} />
          </div>
        )}
      </section>

      <section
        data-testid="interaction-history"
        className="rounded-lg border border-l-4 border-l-gold bg-card p-5"
      >
        <h2 className="mb-3 text-lg font-semibold">QF interaction history</h2>
        <p className="text-muted-foreground mb-4 text-xs">QF&apos;s own touchpoints — separate from career.</p>
        {interactions.length === 0 ? (
          <p className="text-muted-foreground text-sm">No interactions yet.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {interactions.map((i) => (
              <li key={i.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                <div className="text-sm">
                  <Badge variant="outline">{i.type}</Badge>{" "}
                  <span className="font-medium">{i.title}</span>
                  <span className="text-muted-foreground"> · {fmtDate(i.startDate)}</span>
                </div>
                {canRemove && !archived && (
                  <form action={softDeleteInteraction.bind(null, i.id)}>
                    <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>
                      Remove
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        {canInteract && !archived && (
          <div className="mt-5 border-t pt-4">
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
    </div>
  );
}
