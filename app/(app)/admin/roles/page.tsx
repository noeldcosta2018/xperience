import { listRolesWithCounts } from "@/lib/admin/queries";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n/server";
import { requireSuperAdmin } from "@/lib/auth/session";

export default async function AdminRolesPage() {
  await requireSuperAdmin();
  const { t } = await getI18n();
  const roles = await listRolesWithCounts();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("admin.roles.title")}</h1>
      <p className="text-muted-foreground text-sm">
        {t("admin.roles.intro")}
      </p>
      <ul className="flex flex-col gap-2">
        {roles.map((r) => (
          <li key={r.id} className="bg-card rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">{r.name}</span>
              <Badge variant="secondary">{r._count.users} {t("admin.roles.usersSuffix")}</Badge>
            </div>
            <pre className="text-muted-foreground mt-2 overflow-x-auto text-xs">
              {JSON.stringify(r.permissions, null, 2)}
            </pre>
          </li>
        ))}
      </ul>
    </div>
  );
}
