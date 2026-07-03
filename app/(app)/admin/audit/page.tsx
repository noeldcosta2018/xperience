import { redirect } from "next/navigation";
import type { AuditAction } from "@prisma/client";
import { getSessionContext } from "@/lib/auth/session";
import { canViewAudit } from "@/lib/access/can";
import { listAudit } from "@/lib/admin/queries";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n/server";

const ACTIONS: AuditAction[] = [
  "CREATE", "UPDATE", "DELETE", "GRANT", "IMPORT", "MAP", "STATUS_CHANGE",
];

function fmt(d: Date): string {
  return new Date(d).toISOString().replace("T", " ").slice(0, 19);
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const ctx = await getSessionContext();
  if (!ctx || !canViewAudit(ctx.roleName)) redirect("/");

  const { t } = await getI18n();
  const { action } = await searchParams;
  const actionFilter = ACTIONS.includes(action as AuditAction) ? (action as AuditAction) : undefined;

  // ENTITY_ADMIN sees only its own entity's rows; SUPER_ADMIN sees all.
  const rows = await listAudit({
    action: actionFilter,
    qfEntityId: ctx.roleName === "SUPER_ADMIN" ? undefined : ctx.qfEntityId,
    limit: 100,
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("admin.audit.title")}</h1>
      <p className="text-muted-foreground text-sm">
        {t("admin.audit.intro")}
      </p>

      <form method="get" className="flex items-center gap-2 text-sm">
        <label htmlFor="action" className="font-medium">{t("admin.audit.action")}</label>
        <select id="action" name="action" defaultValue={actionFilter ?? ""} className="border-input h-9 rounded-md border bg-transparent px-3 text-sm">
          <option value="">{t("admin.audit.all")}</option>
          {ACTIONS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
        <button type="submit" className="underline">{t("admin.audit.filter")}</button>
      </form>

      <table className="w-full text-sm">
        <thead className="text-muted-foreground text-start text-xs uppercase">
          <tr><th className="p-2">{t("admin.audit.colWhen")}</th><th className="p-2">{t("admin.audit.colUser")}</th><th className="p-2">{t("admin.audit.colAction")}</th><th className="p-2">{t("admin.audit.colResource")}</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} data-testid="audit-row" className="border-t">
              <td className="text-muted-foreground p-2 text-xs">{fmt(r.createdAt)}</td>
              <td className="p-2">{r.userEmail}</td>
              <td className="p-2"><Badge variant="secondary">{t(`admin.action${r.action}`)}</Badge></td>
              <td className="p-2 text-xs">{r.resourceType} · {r.resourceId.slice(0, 8)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
