import Link from "next/link";
import { listOrganizations } from "@/lib/directory/queries";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const TYPE_LABEL: Record<string, string> = {
  GOVERNMENT_BODY: "Government body",
  UNIVERSITY: "University",
  NGO: "NGO",
};

export default async function OrganizationsPage() {
  const [orgs, ctx] = await Promise.all([listOrganizations(), getSessionContext()]);
  const canEdit = ctx ? canEditProfiles(ctx.roleName) : false;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Organizations</h1>
        {canEdit && (
          <Link href="/organizations/new" className={buttonVariants({})}>
            Add organization
          </Link>
        )}
      </div>

      {orgs.length === 0 ? (
        <p className="text-muted-foreground">No organizations yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {orgs.map((o) => (
            <li key={o.id}>
              <Link
                href={`/organizations/${o.id}`}
                className="bg-card hover:border-primary/40 flex items-center justify-between rounded-lg border p-4"
              >
                <span className="font-medium">{o.name}</span>
                <div className="flex gap-2">
                  <Badge variant="outline">{TYPE_LABEL[o.type] ?? o.type}</Badge>
                  <Badge variant="secondary">
                    {o.locationType === "LOCAL" ? "Local" : "International"}
                  </Badge>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
