import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canManageEntities } from "@/lib/access/can";
import { listEntitiesFull } from "@/lib/admin/queries";
import { createEntity, updateEntity } from "@/lib/admin/entities";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminEntitiesPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canManageEntities(ctx.roleName)) redirect("/admin/users");
  const { t } = await getI18n();
  const entities = await listEntitiesFull();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("admin.entities.title")}</h1>

      <form action={createEntity} className="bg-card flex flex-wrap items-end gap-2 rounded-lg border p-4">
        <div className="grid gap-1.5">
          <label className="text-sm font-medium" htmlFor="name">{t("admin.entities.name")}</label>
          <Input id="name" name="name" required placeholder="WISE" />
        </div>
        <div className="grid gap-1.5">
          <label className="text-sm font-medium" htmlFor="slug">{t("admin.entities.slug")}</label>
          <Input id="slug" name="slug" required placeholder="wise" />
        </div>
        <div className="grid gap-1.5">
          <label className="text-sm font-medium" htmlFor="primaryColor">{t("admin.entities.colour")}</label>
          <Input id="primaryColor" name="primaryColor" placeholder="#660033" className="w-28" />
        </div>
        <Button type="submit" data-testid="add-entity">{t("admin.entities.add")}</Button>
      </form>

      <ul className="flex flex-col gap-2">
        {entities.map((e) => (
          <li key={e.id} className="bg-card rounded-lg border p-4">
            <form action={updateEntity.bind(null, e.id)} className="flex flex-wrap items-end gap-2 text-sm">
              <div className="grid gap-1.5">
                <span className="text-muted-foreground text-xs">{e.slug} · {e._count.users} {t("admin.entities.usersSuffix")}</span>
                <Input name="name" defaultValue={e.name} className="w-40" />
              </div>
              <Input name="primaryColor" defaultValue={e.primaryColor ?? ""} className="w-28" />
              <select name="status" defaultValue={e.status} className="border-input h-9 rounded-md border bg-transparent px-3 text-sm">
                <option value="ACTIVE">{t("admin.entities.statusActive")}</option>
                <option value="INACTIVE">{t("admin.entities.statusInactive")}</option>
              </select>
              <Badge variant="secondary">
                {e.status === "ACTIVE"
                  ? t("admin.entities.statusActive")
                  : t("admin.entities.statusInactive")}
              </Badge>
              <Button type="submit" variant="outline" size="sm">{t("admin.entities.save")}</Button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
