import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canAccessAdmin } from "@/lib/access/can";
import { listDefinitions } from "@/lib/workflow/queries";
import { createDefinition } from "@/lib/workflow/actions";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Workflows · Admin · Xperience" };

const SUBJECTS = ["EXPERT_REQUEST", "PERSON", "ORGANIZATION", "POSITION", "TASK", "GENERIC"];
const selectCls =
  "border-border bg-background h-9 rounded-md border px-2.5 text-sm";

export default async function AdminWorkflowsPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canAccessAdmin(ctx.roleName)) redirect("/directory");
  const actor = { userId: ctx.userId, roleName: ctx.roleName, qfEntityId: ctx.qfEntityId };
  const defs = await listDefinitions(actor);
  const isSuper = ctx.roleName === "SUPER_ADMIN";

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Workflows"
        subtitle="Configurable review, task and approval flows with up to five levels. Route a subject through the levels you define."
      />

      {/* Create */}
      <section className="bg-card border-border flex flex-col gap-3 rounded-xl border p-5">
        <h2 className="text-sm font-semibold">New workflow</h2>
        <form action={createDefinition} className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-muted-foreground text-xs">Name</label>
            <Input name="name" required placeholder="Expert access approval" className="h-9 w-64" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-muted-foreground text-xs">Applies to</label>
            <select name="subjectType" className={selectCls} defaultValue="EXPERT_REQUEST">
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s.replace("_", " ").toLowerCase()}
                </option>
              ))}
            </select>
          </div>
          {isSuper && (
            <div className="flex flex-col gap-1">
              <label className="text-muted-foreground text-xs">Scope</label>
              <select name="scope" className={selectCls} defaultValue="global">
                <option value="global">Shared (all entities)</option>
                <option value="entity">My entity only</option>
              </select>
            </div>
          )}
          <Input name="description" placeholder="Optional description" className="h-9 min-w-48 flex-1" />
          <Button type="submit">Create</Button>
        </form>
        <p className="text-muted-foreground text-xs">
          After creating, open the workflow to add its levels. A shared workflow applies to any entity that
          has no workflow of its own for that subject.
        </p>
      </section>

      {/* List */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold">Defined workflows</h2>
        {defs.length === 0 ? (
          <p className="text-muted-foreground border-border rounded-xl border border-dashed py-12 text-center text-sm">
            No workflows yet.
          </p>
        ) : (
          <ul className="divide-border bg-card border-border divide-y rounded-xl border">
            {defs.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <Link href={`/admin/workflows/${d.id}`} className="font-medium hover:underline">
                    {d.name}
                  </Link>
                  <div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="outline" className="text-[10px]">
                      {String(d.subjectType).replace("_", " ").toLowerCase()}
                    </Badge>
                    <span>{d.qfEntity ? d.qfEntity.name : "Shared"}</span>
                    <span>· {d.stages.length}/5 levels</span>
                    <span>· {d._count.instances} run</span>
                    {!d.isActive && <Badge variant="outline" className="text-[10px]">Inactive</Badge>}
                  </div>
                </div>
                <Link href={`/admin/workflows/${d.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Configure
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
