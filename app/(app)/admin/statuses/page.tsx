import { listMappingStatuses } from "@/lib/admin/queries";
import { createMappingStatus, updateMappingStatus } from "@/lib/admin/statuses";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default async function AdminStatusesPage() {
  const statuses = await listMappingStatuses();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Succession statuses</h1>
      <p className="text-muted-foreground text-sm">
        The mapping status stages (Shortlisted → Confirmed, with exits). Admin-managed, no code change.
      </p>

      <form action={createMappingStatus} className="bg-card flex flex-wrap items-end gap-2 rounded-lg border p-4">
        <div className="grid gap-1.5">
          <label className="text-xs font-medium" htmlFor="name">Name</label>
          <Input id="name" name="name" required placeholder="Under Consideration" />
        </div>
        <div className="grid gap-1.5">
          <label className="text-xs font-medium" htmlFor="order">Order</label>
          <Input id="order" name="order" type="number" defaultValue={statuses.length + 1} className="w-20" />
        </div>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" name="isTerminal" /> Terminal (exit)
        </label>
        <Button type="submit" data-testid="add-status">Add status</Button>
      </form>

      <ul className="flex flex-col gap-2">
        {statuses.map((s) => (
          <li key={s.id} className="bg-card rounded-lg border p-3">
            <form action={updateMappingStatus.bind(null, s.id)} className="flex flex-wrap items-center gap-2 text-sm">
              <Input name="order" type="number" defaultValue={s.order} className="w-16" />
              <Input name="name" defaultValue={s.name} className="w-52" />
              <label className="flex items-center gap-1.5 text-xs">
                <input type="checkbox" name="isTerminal" defaultChecked={s.isTerminal} /> Terminal
              </label>
              <label className="flex items-center gap-1.5 text-xs">
                <input type="checkbox" name="isActive" defaultChecked={s.isActive} /> Active
              </label>
              {s.isTerminal && <Badge variant="outline">exit</Badge>}
              {!s.isActive && <Badge variant="secondary">retired</Badge>}
              <Button type="submit" variant="outline" size="sm">Save</Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
