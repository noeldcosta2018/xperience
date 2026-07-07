import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { listMyQueue, listMyInstances } from "@/lib/workflow/queries";
import { actStep } from "@/lib/workflow/actions";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Workflows · Xperience" };

const STATUS_VARIANT: Record<string, "secondary" | "outline" | "default"> = {
  IN_PROGRESS: "default",
  APPROVED: "secondary",
  COMPLETED: "secondary",
  REJECTED: "outline",
  CANCELLED: "outline",
};

export default async function WorkflowsPage() {
  const ctx = await getSessionContext();
  if (!ctx) redirect("/login");
  const actor = { userId: ctx.userId, roleName: ctx.roleName, qfEntityId: ctx.qfEntityId };
  const [queue, mine] = await Promise.all([listMyQueue(actor), listMyInstances(actor)]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Workflows"
        subtitle="Reviews, task assignments and approvals routed to you, and the requests you have raised."
      />

      {/* Needs your action */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Needs your action</h2>
          <Badge variant="secondary">{queue.length}</Badge>
        </div>

        {queue.length === 0 ? (
          <p className="text-muted-foreground border-border rounded-xl border border-dashed py-12 text-center text-sm">
            Nothing waiting on you.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {queue.map((s) => {
              const isApproval = s.type === "APPROVAL";
              return (
                <li key={s.id} className="bg-card border-border rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link href={`/workflows/${s.instanceId}`} className="font-medium hover:underline">
                        {s.instanceTitle}
                      </Link>
                      <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-2 text-xs">
                        <span>{s.definitionName}</span>
                        <span>·</span>
                        <span>
                          {s.name} (level {s.level} of {s.totalLevels})
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {s.type}
                        </Badge>
                        {s.entityName && <span>· {s.entityName}</span>}
                        {s.overdue && (
                          <Badge variant="outline" className="text-coral-ink border-coral/40 text-[10px]">
                            Overdue
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <form action={actStep.bind(null, s.id)} className="mt-3 flex flex-wrap items-center gap-2">
                    <input type="hidden" name="instanceId" value={s.instanceId} />
                    <input
                      name="comment"
                      placeholder="Add a comment (optional)"
                      className="border-border bg-background h-9 min-w-0 flex-1 rounded-md border px-3 text-sm"
                    />
                    {isApproval ? (
                      <>
                        <Button type="submit" name="action" value="APPROVE" size="sm">
                          Approve
                        </Button>
                        <Button type="submit" name="action" value="REJECT" size="sm" variant="outline">
                          Reject
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button type="submit" name="action" value="COMPLETE" size="sm">
                          Mark done
                        </Button>
                        <Button type="submit" name="action" value="REJECT" size="sm" variant="outline">
                          Send back
                        </Button>
                      </>
                    )}
                    <Button type="submit" name="action" value="COMMENT" size="sm" variant="ghost">
                      Comment only
                    </Button>
                  </form>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Your submissions */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Your submissions</h2>
        {mine.length === 0 ? (
          <p className="text-muted-foreground text-sm">You have not started any workflows.</p>
        ) : (
          <ul className="divide-border bg-card border-border divide-y rounded-xl border">
            {mine.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <Link href={`/workflows/${i.id}`} className="truncate font-medium hover:underline">
                    {i.title}
                  </Link>
                  <div className="text-muted-foreground text-xs">
                    {i.definition.name} · level {i.currentLevel} of {i.definition.stages.length}
                  </div>
                </div>
                <Badge variant={STATUS_VARIANT[i.status] ?? "outline"}>{i.status.replace("_", " ")}</Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
