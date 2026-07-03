import { getFieldGatingEnabled } from "@/lib/admin/config";
import { setFieldGating } from "@/lib/admin/settings";
import { getSessionContext } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminSettingsPage() {
  const [enabled, ctx] = await Promise.all([getFieldGatingEnabled(), getSessionContext()]);
  const isSuper = ctx?.roleName === "SUPER_ADMIN";
  const { t } = await getI18n();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("admin.settings.title")}</h1>

      <section className="bg-card rounded-lg border p-5">
        <div className="mb-2 flex items-center gap-2">
          <h2 className="text-lg font-semibold">{t("admin.settings.fieldGating")}</h2>
          <Badge variant={enabled ? "default" : "secondary"} data-testid="field-gating-status">
            {enabled ? t("admin.settings.enabled") : t("admin.settings.disabled")}
          </Badge>
        </div>
        <p className="text-muted-foreground mb-4 text-sm">
          {t("admin.settings.fieldGatingIntro")}
        </p>
        {isSuper ? (
          <form action={setFieldGating.bind(null, !enabled)}>
            <Button type="submit" variant="outline">
              {enabled ? t("admin.settings.disable") : t("admin.settings.enable")}
            </Button>
          </form>
        ) : (
          <p className="text-muted-foreground text-xs">{t("admin.settings.superOnly")}</p>
        )}
      </section>
    </div>
  );
}
