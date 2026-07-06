import { getSessionContext } from "@/lib/auth/session";
import { listUsers, listEntitiesFull, listRolesWithCounts } from "@/lib/admin/queries";
import { createUser, updateUser } from "@/lib/admin/users";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminUsersPage() {
  const ctx = await getSessionContext();
  const isSuper = ctx?.roleName === "SUPER_ADMIN";
  const { t } = await getI18n();
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  const [users, entities, roles] = await Promise.all([
    listUsers(viewer),
    listEntitiesFull(),
    listRolesWithCounts(),
  ]);
  const assignableRoles = isSuper ? roles : roles.filter((r) => r.name !== "SUPER_ADMIN");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("admin.users.title")}</h1>

      <form action={createUser} className="bg-card grid gap-2 rounded-lg border p-4 sm:grid-cols-2">
        <Input name="name" required placeholder={t("admin.users.namePlaceholder")} />
        <Input name="email" type="email" required placeholder={t("admin.users.emailPlaceholder")} />
        <Input name="password" type="password" required minLength={8} placeholder={t("admin.users.passwordPlaceholder")} />
        {isSuper && (
          <select name="qfEntityId" required className="border-input h-9 rounded-md border bg-transparent px-3 text-sm">
            <option value="">{t("admin.users.entityOption")}</option>
            {entities.map((e) => (
              <option key={e.id} value={e.id}>{e.name}</option>
            ))}
          </select>
        )}
        <select name="roleId" required className="border-input h-9 rounded-md border bg-transparent px-3 text-sm">
          <option value="">{t("admin.users.roleOption")}</option>
          {assignableRoles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>
        <Button type="submit" data-testid="add-user">{t("admin.users.provision")}</Button>
      </form>

      <table className="w-full text-sm">
        <thead className="text-muted-foreground text-start text-xs uppercase">
          <tr><th className="p-2">{t("admin.users.colName")}</th><th className="p-2">{t("admin.users.colEntity")}</th><th className="p-2">{t("admin.users.colRole")}</th><th className="p-2">{t("admin.users.colStatus")}</th></tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id} data-testid="user-row" className="border-t">
              <td className="p-2">
                <div className="font-medium">{u.name}</div>
                <div className="text-muted-foreground text-xs">{u.email}</div>
              </td>
              <td className="p-2">{u.qfEntity.name}</td>
              <td className="p-2">
                <form action={updateUser.bind(null, u.id)} className="flex items-center gap-1">
                  <select name="roleId" defaultValue={u.role.id} className="border-input h-8 rounded-md border bg-transparent px-2 text-xs">
                    {assignableRoles.map((r) => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <select name="status" defaultValue={u.status} className="border-input h-8 rounded-md border bg-transparent px-2 text-xs">
                    <option value="ACTIVE">{t("admin.users.statusActive")}</option>
                    <option value="SUSPENDED">{t("admin.users.statusSuspended")}</option>
                  </select>
                  <button type="submit" className="text-xs underline">{t("admin.users.save")}</button>
                </form>
              </td>
              <td className="p-2">
                <Badge variant="secondary">
                  {u.status === "ACTIVE"
                    ? t("admin.users.statusActive")
                    : t("admin.users.statusSuspended")}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
