import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { getInstance } from "@/lib/workflow/queries";
import { canActOnStep } from "@/lib/workflow/engine";
import { actStep } from "@/lib/workflow/actions";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Workflow · Xperience" };

const STEP_VARIANT: Record<string, "secondary" | "outline" | "default"> = {
  APPROVED: "secondary",
  DONE: "secondary",
  REJECTED: "outline",
  PENDING: "default",
  IN_PROGRESS: "default",
};

function assigneeLabel(s: {
  assigneeType: string;
  assigneeRole: string | null;
  assigneeUserId: string | null;
}, nameById: Map<string, string>) {
  switch (s.assigneeType) {
    case "USER":
      return s.assigneeUserId ? (nameById.get(s.assigneeUserId) ?? "Assigned user") : "Unassigned";
    case "ROLE":
      return s.assigneeRole ?? "Role";
    case "ENTITY_ADMIN":
      return "Entity admin";
    case "SUPER_ADMIN":
      return "Super admin";
    case "INITIATOR":
      return "Initiator";
    default:
      return s.assigneeType;
  }
}

export default async function InstancePage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getSessionContext();
  if (!ctx) redirect("/login");
  const { id } = await params;
  const data = await getInstance(id);
  if (!data) notFound();
  const { instance, nameById } = data;
  const actor = { userId: ctx.userId, roleName: ctx.roleName, qfEntityId: ctx.qfEntityId };

  // The current actionable step: the last still-open step.
  const openSteps = instance.steps.filter((s) => s.status === "PENDING" || s.status === "IN_PROGRESS");
  const current = openSteps[openSteps.length - 1] ?? null;
  const canAct = current
    ? canActOnStep(current, { initiatedById: instance.initiatedById }, actor)
    : false;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={instance.title}
        subtitle={`${instance.definition.name} · ${String(instance.subjectType).replace("_", " ").toLowerCase()}`}
        action={<Badge variant={STEP_VARIANT[instance.status] ?? "outline"}>{instance.status.replace("_", " ")}</Badge>}
      />

      <p className="text-muted-foreground text-sm">
        Raised by {nameById.get(instance.initiatedById) ?? "a user"} · {instance.definition.stages.length}{" "}
        level{instance.definition.stages.length === 1 ? "" : "s"}
      </p>

      {/* Step ladder */}
      <ol className="flex flex-col gap-3">
        {instance.steps.map((s) => {
          const isCurrent = current?.id === s.id;
          return (
            <li
              key={s.id}
              className={`rounded-xl border p-4 ${isCurrent ? "border-coral/50 bg-coral/5" : "border-border bg-card"}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="bg-muted grid size-6 place-items-center rounded-full text-xs font-semibold">
                    {s.level}
                  </span>
                  <span className="font-medium">{s.name}</span>
                  <Badge variant="outline" className="text-[10px]">
                    {s.type}
                  </Badge>
                </div>
                <Badge variant={STEP_VARIANT[s.status] ?? "outline"}>{s.status.replace("_", " ")}</Badge>
              </div>
              <div className="text-muted-foreground mt-2 text-xs">
                Assignee: {assigneeLabel(s, nameById)}
                {s.decidedById && (
                  <>
                    {" · "}
                    {s.status === "APPROVED" || s.status === "DONE" ? "Actioned" : "Decided"} by{" "}
                    {nameById.get(s.decidedById) ?? "a user"}
                    {s.decidedAt ? ` on ${new Date(s.decidedAt).toISOString().slice(0, 10)}` : ""}
                  </>
                )}
              </div>
              {s.comment && (
                <p className="border-border text-muted-foreground mt-2 border-l-2 pl-3 text-sm italic">
                  “{s.comment}”
                </p>
              )}

              {/* Action form on the current step, if the viewer may act. */}
              {isCurrent && canAct && (
                <form action={actStep.bind(null, s.id)} className="mt-3 flex flex-wrap items-center gap-2">
                  <input type="hidden" name="instanceId" value={instance.id} />
                  <input
                    name="comment"
                    placeholder="Add a comment (optional)"
                    className="border-border bg-background h-9 min-w-0 flex-1 rounded-md border px-3 text-sm"
                  />
                  {s.type === "APPROVAL" ? (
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
                </form>
              )}
              {isCurrent && !canAct && (
                <p className="text-muted-foreground mt-2 text-xs">Waiting on {assigneeLabel(s, nameById)}.</p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
