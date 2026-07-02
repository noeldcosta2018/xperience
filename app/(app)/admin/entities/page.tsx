import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canManageEntities } from "@/lib/access/can";
import { listEntitiesFull } from "@/lib/admin/queries";
import { createEntity, updateEntity } from "@/lib/admin/entities";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function AdminEntitiesPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canManageEntities(ctx.roleName)) redirect("/admin/users");
  const entities = await listEntitiesFull();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Entities</h1>

      <form action={createEntity} className="bg-card flex flex-wrap items-end gap-2 rounded-lg border p-4">
        <div className="grid gap-1.5">
          <label className="text-sm font-medium" htmlFor="name">Name</label>
          <Input id="name" name="name" required placeholder="WISE" />
        </div>
        <div className="grid gap-1.5">
          <label className="text-sm font-medium" htmlFor="slug">Slug</label>
          <Input id="slug" name="slug" required placeholder="wise" />
        </div>
        <div className="grid gap-1.5">
          <label className="text-sm font-medium" htmlFor="primaryColor">Colour</label>
          <Input id="primaryColor" name="primaryColor" placeholder="#660033" className="w-28" />
        </div>
        <Button type="submit" data-testid="add-entity">Add entity</Button>
      </form>

      <ul className="flex flex-col gap-2">
        {entities.map((e) => (
          <li key={e.id} className="bg-card rounded-lg border p-4">
            <form action={updateEntity.bind(null, e.id)} className="flex flex-wrap items-end gap-2 text-sm">
              <div className="grid gap-1.5">
                <span className="text-muted-foreground text-xs">{e.slug} · {e._count.users} users</span>
                <Input name="name" defaultValue={e.name} className="w-40" />
              </div>
              <Input name="primaryColor" defaultValue={e.primaryColor ?? ""} className="w-28" />
              <select name="status" defaultValue={e.status} className="border-input h-9 rounded-md border bg-transparent px-3 text-sm">
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
              <Badge variant="secondary">{e.status}</Badge>
              <Button type="submit" variant="outline" size="sm">Save</Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
