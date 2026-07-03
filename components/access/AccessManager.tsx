"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createGrant, revokeGrant } from "@/lib/access/actions";

type Grant = {
  id: string;
  subjectType: "ENTITY" | "USER";
  subjectId: string;
  level: "VIEW" | "EDIT" | "FULL";
};

// Per-profile access grants. Visible only to those who can manage grants
// (entity/super admins with FULL on this resource). Owner keeps full edit by
// default; grants open EDIT/FULL to other entities.
export function AccessManager({
  resourceType,
  resourceId,
  ownerEntityId,
  grants,
  entities,
}: {
  resourceType: "PERSON" | "ORGANIZATION";
  resourceId: string;
  ownerEntityId: string | null;
  grants: Grant[];
  entities: { id: string; name: string }[];
}) {
  const nameOf = (id: string) => entities.find((e) => e.id === id)?.name ?? id;
  const entityGrants = grants.filter((g) => g.subjectType === "ENTITY");

  return (
    <div data-testid="access-manager" className="flex flex-col gap-3 text-sm">
      <p className="text-muted-foreground text-xs">
        Owner: <strong>{ownerEntityId ? nameOf(ownerEntityId) : "Not set"}</strong> (full edit).
        Other entities read by default; grant EDIT/FULL below.
      </p>

      <div className="flex flex-col gap-2">
        {entityGrants.length === 0 ? (
          <span className="text-muted-foreground">No grants.</span>
        ) : (
          entityGrants.map((g) => (
            <div key={g.id} data-testid="grant-row" className="flex items-center gap-2">
              <Badge variant="secondary">{nameOf(g.subjectId)}</Badge>
              <Badge variant="outline">{g.level}</Badge>
              <form action={revokeGrant.bind(null, g.id)}>
                <button type="submit" className="text-muted-foreground hover:text-destructive text-xs">
                  revoke
                </button>
              </form>
            </div>
          ))
        )}
      </div>

      <form
        action={createGrant.bind(null, resourceType, resourceId)}
        className="flex flex-wrap items-center gap-2"
      >
        <select
          name="subjectEntityId"
          required
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          <option value="">Entity…</option>
          {entities
            .filter((e) => e.id !== ownerEntityId)
            .map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
        </select>
        <select
          name="level"
          defaultValue="EDIT"
          className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
        >
          <option value="VIEW">View</option>
          <option value="EDIT">Edit</option>
          <option value="FULL">Full</option>
        </select>
        <Button type="submit" variant="outline" size="sm" data-testid="grant-access">
          Grant
        </Button>
      </form>
    </div>
  );
}
