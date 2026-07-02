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

const TYPE_LABEL: Record<string, string> = {
  GOVERNMENT_BODY: "Government body",
  UNIVERSITY: "University",
  NGO: "NGO",
};

function fmtDate(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

export default async function OrganizationProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getOrganization(id);
  if (!data) notFound();
  const { organization, affiliations, interactions, tags, grants } = data;

  const ctx = await getSessionContext();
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
    <div className="flex flex-col gap-6">
      {archived && (
        <div
          data-testid="archived-banner"
          className="bg-muted text-muted-foreground flex items-center justify-between rounded-lg border p-3 text-sm"
        >
          <span>Archived on {fmtDate(organization.deletedAt)}. History is preserved.</span>
          {canRemove && (
            <form action={restoreOrganization.bind(null, organization.id)}>
              <button type="submit" className={buttonVariants({ variant: "outline", size: "sm" })}>
                Restore
              </button>
            </form>
          )}
        </div>
      )}

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold" data-testid="org-name">
            {organization.name}
          </h1>
          <p className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="outline">{TYPE_LABEL[organization.type] ?? organization.type}</Badge>
            <span>{organization.locationType === "LOCAL" ? "Local" : "International"}</span>
            {organization.country && <span>· {organization.country}</span>}
            {organization.region && <span>· {organization.region}</span>}
            {organization.website && (
              <a href={organization.website} className="text-primary underline">
                Website
              </a>
            )}
          </p>
        </div>
        {canEdit && !archived && (
          <div className="flex gap-2">
            <Link href={`/organizations/${organization.id}/edit`} className={buttonVariants({ variant: "outline" })}>
              Edit
            </Link>
            <form action={softDeleteOrganization.bind(null, organization.id)}>
              <button type="submit" className={buttonVariants({ variant: "destructive" })}>
                Archive
              </button>
            </form>
          </div>
        )}
      </div>

      {organization.description && (
        <section className="bg-card rounded-lg border p-5 text-sm">
          <h2 className="mb-2 text-xs font-semibold tracking-wide uppercase">Description</h2>
          <p className="whitespace-pre-wrap">{organization.description}</p>
        </section>
      )}

      <section className="bg-card rounded-lg border p-5 text-sm">
        <h2 className="mb-1 text-xs font-semibold tracking-wide uppercase">Primary contact</h2>
        <p>{organization.primaryContact ?? "—"}</p>
      </section>

      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-3 text-xs font-semibold tracking-wide uppercase">Tags</h2>
        <TagManager
          subjectType="ORGANIZATION"
          subjectId={organization.id}
          assigned={tags}
          options={tagOptions}
          canManage={canTag && !archived}
        />
      </section>

      {canGrant && (
        <section className="bg-card rounded-lg border p-5">
          <h2 className="mb-3 text-xs font-semibold tracking-wide uppercase">Access</h2>
          <AccessManager
            resourceType="ORGANIZATION"
            resourceId={organization.id}
            ownerEntityId={organization.ownerEntityId}
            grants={grants}
            entities={entities}
          />
        </section>
      )}

      {/* Affiliated people — everyone ever affiliated, past and present. */}
      <section
        data-testid="affiliated-people"
        className="bg-card rounded-lg border p-5"
      >
        <h2 className="mb-3 text-lg font-semibold">Affiliated people</h2>
        <p className="text-muted-foreground mb-4 text-xs">
          Everyone ever affiliated — past and present. This is the institutional memory.
        </p>
        {affiliations.length === 0 ? (
          <p className="text-muted-foreground text-sm">No affiliations recorded.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {affiliations.map((a) => (
              <li key={a.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                <div className="text-sm">
                  <Link href={`/people/${a.personId}`} className="font-medium hover:underline">
                    {a.person.fullName}
                  </Link>
                  <span className="text-muted-foreground">
                    {" "}
                    — {a.role} · {fmtDate(a.startDate)} to {a.endDate ? fmtDate(a.endDate) : "present"}
                  </span>
                </div>
                {a.isCurrent ? (
                  <Badge className="bg-primary text-primary-foreground">Current</Badge>
                ) : (
                  <Badge variant="secondary">Past</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        data-testid="org-interaction-history"
        className="rounded-lg border border-l-4 border-l-gold bg-card p-5"
      >
        <h2 className="mb-3 text-lg font-semibold">QF interaction history</h2>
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
              subjectType="ORGANIZATION"
              subjectId={organization.id}
              initiativeTags={initiativeTags}
            />
          </div>
        )}
      </section>
    </div>
  );
}
