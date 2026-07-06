import { listExpertise } from "@/lib/admin/queries";
import { createExpertise, renameExpertise } from "@/lib/admin/expertise";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n/server";
import { requireSuperAdmin } from "@/lib/auth/session";

export default async function AdminExpertisePage() {
  await requireSuperAdmin();
  const { t } = await getI18n();
  const expertise = await listExpertise();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("admin.expertise.title")}</h1>
      <p className="text-muted-foreground text-sm">{t("admin.expertise.intro")}</p>

      <form action={createExpertise} className="bg-card flex items-end gap-2 rounded-lg border p-4">
        <Input name="name" required placeholder={t("admin.expertise.newPlaceholder")} className="max-w-xs" />
        <Button type="submit" data-testid="add-expertise">{t("admin.expertise.add")}</Button>
      </form>

      <ul className="flex flex-col gap-2">
        {expertise.map((e) => (
          <li key={e.id} className="bg-card flex items-center justify-between rounded-lg border p-3 text-sm">
            <form action={renameExpertise.bind(null, e.id)} className="flex items-center gap-2">
              <Input name="name" defaultValue={e.name} className="w-64" />
              <Button type="submit" variant="outline" size="sm">{t("admin.expertise.rename")}</Button>
            </form>
            <Badge variant="secondary">{e._count.people} {t("admin.expertise.peopleSuffix")}</Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
