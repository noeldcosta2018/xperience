import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canAccessAdmin } from "@/lib/access/can";
import { getDefinition } from "@/lib/workflow/queries";
import { prisma } from "@/lib/db/prisma";
import { updateDefinition, deleteDefinition, addStage, removeStage } from "@/lib/workflow/actions";
import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Configure workflow · Admin · Xperience" };

const STAGE_TYPES = ["APPROVAL", "REVIEW", "TASK"];
const ASSIGNEES = ["ROLE", "USER", "ENTITY_ADMIN", "SUPER_ADMIN", "INITIATOR"];
const REJECTS = ["RESTART", "STEP_BACK", "CANCEL"];
const selectCls = "border-border bg-background h-9 rounded-md border px-2.5 text-sm";

export default async function ConfigureWorkflowPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await getSessionContext();
  if (!ctx || !canAccessAdmin(ctx.roleName)) redirect("/directory");
  const { id } = await params;
  const def = await getDefinition(id);
  if (!def) notFound();

  const canManage =
    ctx.roleName === "SUPER_ADMIN" || (ctx.roleName === "ENTITY_ADMIN" && def.qfEntityId === ctx.qfEntityId);

  const [roles, users, entities] = await Promise.all([
    prisma.role.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" }, take: 200 }),
    prisma.qFEntity.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={def.name}
        subtitle={`Applies to ${String(def.subjectType).replace("_", " ").toLowerCase()} · ${def.qfEntity ? def.qfEntity.name : "Shared across entities"}`}
        action={
          <Link href="/admin/workflows" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            All workflows
          </Link>
        }
      />

      {!canManage && (
        <p className="text-muted-foreground border-border rounded-lg border border-dashed p-3 text-sm">
          This is a shared workflow. Only a super admin can change it.
        </p>
      )}

      {/* Details */}
      {canManage && (
        <section className="bg-card border-border flex flex-col gap-3 rounded-xl border p-5">
          <h2 className="text-sm font-semibold">Details</h2>
          <form action={updateDefinition.bind(null, def.id)} className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-muted-foreground text-xs">Name</label>
              <Input name="name" defaultValue={def.name} className="h-9 w-64" />
            </div>
            <Input name="description" defaultValue={def.description ?? ""} placeholder="Description" className="h-9 min-w-48 flex-1" />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="isActive" defaultChecked={def.isActive} /> Active
            </label>
            <Button type="submit" variant="outline">Save</Button>
          </form>
        </section>
      )}

      {/* Stages */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold">Levels</h2>
          <Badge variant="secondary">{def.stages.length}/5</Badge>
        </div>

        {def.stages.length === 0 ? (
          <p className="text-muted-foreground text-sm">No levels yet. Add the first below.</p>
        ) : (
          <ol className="flex flex-col gap-2">
            {def.stages.map((s) => (
              <li key={s.id} className="bg-card border-border flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4">
                <div className="flex items-center gap-2">
                  <span className="bg-muted grid size-6 place-items-center rounded-full text-xs font-semibold">{s.level}</span>
                  <span className="font-medium">{s.name}</span>
                  <Badge variant="outline" className="text-[10px]">{s.type}</Badge>
                  <span className="text-muted-foreground text-xs">
                    → {s.assigneeType === "ROLE" ? s.assigneeRole : s.assigneeType.replace("_", " ").toLowerCase()}
                    {s.slaHours ? ` · SLA ${s.slaHours}h` : ""} · on reject: {s.onReject.replace("_", " ").toLowerCase()}
                  </span>
                </div>
                {canManage && (
                  <form action={removeStage.bind(null, s.id)}>
                    <Button type="submit" variant="ghost" size="sm" className="text-coral-ink">
                      Remove
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ol>
        )}

        {/* Add stage */}
        {canManage && def.stages.length < 5 && (
          <form action={addStage.bind(null, def.id)} className="bg-card border-border mt-1 flex flex-col gap-3 rounded-xl border p-5">
            <h3 className="text-sm font-semibold">Add level {def.stages.length + 1}</h3>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-muted-foreground text-xs">Name</label>
                <Input name="name" placeholder={`Level ${def.stages.length + 1}`} className="h-9 w-52" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-muted-foreground text-xs">Type</label>
                <select name="type" className={selectCls} defaultValue="APPROVAL">
                  {STAGE_TYPES.map((x) => <option key={x} value={x}>{x.toLowerCase()}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-muted-foreground text-xs">Assign to</label>
                <select name="assigneeType" className={selectCls} defaultValue="ROLE">
                  {ASSIGNEES.map((x) => <option key={x} value={x}>{x.replace("_", " ").toLowerCase()}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-muted-foreground text-xs">Role (if role)</label>
                <select name="assigneeRole" className={selectCls} defaultValue="">
                  <option value="">—</option>
                  {roles.map((r) => <option key={r.name} value={r.name}>{r.name}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-muted-foreground text-xs">User (if user)</label>
                <select name="assigneeUserId" className={selectCls} defaultValue="">
                  <option value="">—</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-muted-foreground text-xs">Entity (if entity admin)</label>
                <select name="assigneeEntityId" className={selectCls} defaultValue="">
                  <option value="">Any</option>
                  {entities.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-muted-foreground text-xs">SLA (hours)</label>
                <Input name="slaHours" type="number" min="1" placeholder="—" className="h-9 w-24" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-muted-foreground text-xs">On reject</label>
                <select name="onReject" className={selectCls} defaultValue="RESTART">
                  {REJECTS.map((x) => <option key={x} value={x}>{x.replace("_", " ").toLowerCase()}</option>)}
                </select>
              </div>
              <Button type="submit">Add level</Button>
            </div>
          </form>
        )}
      </section>

      {/* Danger */}
      {canManage && (
        <section className="flex flex-col gap-2">
          <form action={deleteDefinition.bind(null, def.id)}>
            <Button type="submit" variant="ghost" size="sm" className="text-coral-ink">
              Delete this workflow
            </Button>
          </form>
        </section>
      )}
    </div>
  );
}
