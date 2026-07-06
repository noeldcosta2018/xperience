import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listPendingRequests } from "@/lib/requests/queries";
import { approveRequest, declineRequest } from "@/lib/requests/actions";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Expert requests · Xperience" };

// Qatar Foundation (super admin) reviews entity requests for experts. Approving
// links the expert to the requesting entity, unlocking the full profile.
export default async function RequestsPage() {
  const ctx = await getSessionContext();
  if (!ctx || ctx.roleName !== "SUPER_ADMIN") redirect("/directory");
  const pending = await listPendingRequests();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="xp-serif text-3xl font-medium tracking-tight">Expert requests</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Entities requesting access to experts. Approving links the expert to that entity and unlocks the full profile.
        </p>
      </div>

      {pending.length === 0 ? (
        <p className="text-muted-foreground border-border rounded-xl border border-dashed py-16 text-center text-sm">
          No pending requests.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {pending.map((r) => (
            <li
              key={r.id}
              data-testid="request-row"
              className="bg-card border-border flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
            >
              <div>
                <p className="text-sm">
                  <span className="font-medium">{r.entityName}</span>
                  <span className="text-muted-foreground"> requests </span>
                  <span className="font-medium">{r.personName}</span>
                </p>
                <p className="text-muted-foreground mt-0.5 text-xs">
                  {r.requestedBy ? `by ${r.requestedBy}` : ""}
                  {r.note ? ` · ${r.note}` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <form action={approveRequest.bind(null, r.id)}>
                  <Button type="submit" size="sm" data-testid="approve-request">Approve</Button>
                </form>
                <form action={declineRequest.bind(null, r.id)}>
                  <Button type="submit" variant="outline" size="sm" data-testid="decline-request">Decline</Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
