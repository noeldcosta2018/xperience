import Link from "next/link";
import { listPeople } from "@/lib/directory/queries";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Portrait } from "@/components/directory/Portrait";

export default async function PeoplePage() {
  const [people, ctx] = await Promise.all([listPeople(), getSessionContext()]);
  const canEdit = ctx ? canEditProfiles(ctx.roleName) : false;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">People</h1>
        {canEdit && (
          <Link href="/people/new" className={buttonVariants({})}>
            Add person
          </Link>
        )}
      </div>

      {people.length === 0 ? (
        <p className="text-muted-foreground">No people yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {people.map((p) => {
            const current = p.affiliations[0];
            return (
              <li key={p.id}>
                <Link
                  href={`/people/${p.id}`}
                  className="bg-card hover:border-primary/40 flex items-center justify-between rounded-lg border p-4"
                >
                  <div className="flex items-center gap-3">
                    <Portrait name={p.fullName} gender={p.gender} id={p.id} className="h-10 w-10" />
                    <div>
                      <span className="font-medium">
                        {p.honorific ? `${p.honorific} ` : ""}
                        {p.fullName}
                      </span>
                      {current && (
                        <span className="text-muted-foreground ml-2 text-sm">
                          {current.role} · {current.organization.name}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge variant="secondary">
                    {p.locationType === "LOCAL" ? "Local" : "International"}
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
