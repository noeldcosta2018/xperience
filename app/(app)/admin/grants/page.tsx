import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canViewGrants } from "@/lib/access/can";
import { listGrants, listEntitiesFull } from "@/lib/admin/queries";
import { Badge } from "@/components/ui/badge";

export default async function AdminGrantsPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canViewGrants(ctx.roleName)) redirect("/admin/users");

  const [grants, entities] = await Promise.all([listGrants(), listEntitiesFull()]);
  const nameOf = (id: string) => entities.find((e) => e.id === id)?.name ?? id;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Access grants</h1>
      <p className="text-muted-foreground text-sm">Per-profile grants across the directory. Manage them on each profile.</p>

      {grants.length === 0 ? (
        <p className="text-muted-foreground text-sm">No grants.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-muted-foreground text-left text-xs uppercase">
            <tr><th className="p-2">Subject</th><th className="p-2">Resource</th><th className="p-2">Level</th></tr>
          </thead>
          <tbody>
            {grants.map((g) => (
              <tr key={g.id} className="border-t">
                <td className="p-2">
                  {g.subjectType === "ENTITY" ? nameOf(g.subjectId) : `user ${g.subjectId.slice(0, 8)}`}
                </td>
                <td className="p-2">
                  <Link
                    href={g.resourceType === "PERSON" ? `/people/${g.resourceId}` : `/organizations/${g.resourceId}`}
                    className="hover:underline"
                  >
                    {g.resourceType.toLowerCase()} · {g.resourceId.slice(0, 8)}
                  </Link>
                </td>
                <td className="p-2"><Badge variant="outline">{g.level}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
