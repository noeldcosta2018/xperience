import { getSessionContext } from "@/lib/auth/session";
import { getI18n } from "@/lib/i18n/server";
import { getGovernanceOverview } from "@/lib/governance/queries";
import { setEntityGovernance } from "@/lib/governance/actions";
import { SYSTEM_FIELDS } from "@/lib/import/mapping";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Data governance · Xperience" };

const RACI: { key: string; editor: string; focal: string; entityAdmin: string; superAdmin: string }[] = [
  { key: "admin.gov.raciCreate", editor: "R", focal: "C", entityAdmin: "A", superAdmin: "I" },
  { key: "admin.gov.raciValidate", editor: "C", focal: "R", entityAdmin: "A", superAdmin: "I" },
  { key: "admin.gov.raciImport", editor: "R", focal: "C", entityAdmin: "A", superAdmin: "A" },
  { key: "admin.gov.raciAccess", editor: "I", focal: "C", entityAdmin: "R", superAdmin: "A" },
];

const inputClass =
  "border-input bg-background text-foreground h-9 rounded-md border px-2.5 text-sm outline-none";

export default async function GovernancePage() {
  const [{ t }, ctx] = await Promise.all([getI18n(), getSessionContext()]);
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  const data = await getGovernanceOverview(viewer);
  const isSuper = ctx?.roleName === "SUPER_ADMIN";
  const canEdit = (entityId: string) =>
    isSuper || (ctx?.roleName === "ENTITY_ADMIN" && ctx?.qfEntityId === entityId);

  const q = data.quality;
  const tiles = [
    { label: t("admin.gov.totalPeople"), value: q.total },
    { label: t("admin.gov.missingEmail"), value: q.missingEmail },
    { label: t("admin.gov.missingPhone"), value: q.missingPhone },
    { label: t("admin.gov.noAffiliation"), value: q.noAffiliation },
  ];

  return (
    <div className="flex flex-col gap-10">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("admin.gov.title")}</h1>
        <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm">{t("admin.gov.intro")}</p>
      </header>

      {/* Data quality snapshot */}
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold">{t("admin.gov.qualityTitle")}</h2>
        <div className="bg-card border-border flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:gap-8">
          <div className="shrink-0">
            <p className="text-coral-ink text-4xl font-semibold tabular-nums">{q.completeness}%</p>
            <p className="text-muted-foreground mt-1 text-xs tracking-wide uppercase">
              {t("admin.gov.completeness")}
            </p>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.label} className="border-border rounded-lg border p-3">
                <p className="text-xl font-semibold tabular-nums">{tile.value}</p>
                <p className="text-muted-foreground mt-0.5 text-xs">{tile.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Focal persons & SLAs */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold">{t("admin.gov.focalTitle")}</h2>
          <p className="text-muted-foreground mt-1 text-xs">{t("admin.gov.focalIntro")}</p>
        </div>
        <div className="bg-card border-border overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground border-border border-b text-start text-[11px] tracking-wider uppercase">
                <th className="p-3 font-medium">{t("admin.gov.entity")}</th>
                <th className="p-3 font-medium">{t("admin.gov.focalPerson")}</th>
                <th className="p-3 font-medium">{t("admin.gov.slaDays")}</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {data.entities.map((e) => (
                <tr key={e.id} className="border-border/60 border-b last:border-0">
                  <td className="p-3 align-middle font-medium">{e.name}</td>
                  <td className="p-3 align-middle" colSpan={canEdit(e.id) ? 1 : 2}>
                    {canEdit(e.id) ? (
                      <form
                        action={setEntityGovernance.bind(null, e.id)}
                        className="flex flex-wrap items-center gap-2"
                        id={`gov-${e.id}`}
                      >
                        <select name="focalUserId" defaultValue={e.focalUserId ?? ""} className={inputClass}>
                          <option value="">{t("admin.gov.none")}</option>
                          {e.users.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </form>
                    ) : (
                      <span className="text-muted-foreground">
                        {e.focalUserName ?? t("admin.gov.none")}
                      </span>
                    )}
                  </td>
                  {canEdit(e.id) && (
                    <>
                      <td className="p-3 align-middle">
                        <input
                          form={`gov-${e.id}`}
                          name="slaDays"
                          type="number"
                          min={0}
                          max={365}
                          defaultValue={e.slaDays ?? ""}
                          placeholder="—"
                          className={`${inputClass} w-24`}
                        />
                      </td>
                      <td className="p-3 text-end align-middle">
                        <Button form={`gov-${e.id}`} type="submit" variant="outline" size="sm">
                          {t("admin.gov.save")}
                        </Button>
                      </td>
                    </>
                  )}
                  {!canEdit(e.id) && (
                    <td className="text-muted-foreground p-3 align-middle tabular-nums">
                      {e.slaDays ?? "—"}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Governed attribute model */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold">{t("admin.gov.attrTitle")}</h2>
          <p className="text-muted-foreground mt-1 text-xs">{t("admin.gov.attrIntro")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {SYSTEM_FIELDS.map((f) => (
            <span
              key={f.key}
              className="border-border inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm"
            >
              {f.label}
              {"required" in f && f.required && (
                <Badge className="bg-coral/12 text-coral-ink">{t("admin.gov.required")}</Badge>
              )}
            </span>
          ))}
        </div>
      </section>

      {/* RACI */}
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold">{t("admin.gov.raciTitle")}</h2>
        <div className="bg-card border-border overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground border-border border-b text-start text-[11px] tracking-wider uppercase">
                <th className="p-3 font-medium">{t("admin.gov.raciActivity")}</th>
                <th className="p-3 text-center font-medium">{t("admin.gov.roleEditor")}</th>
                <th className="p-3 text-center font-medium">{t("admin.gov.roleFocal")}</th>
                <th className="p-3 text-center font-medium">{t("admin.gov.roleEntityAdmin")}</th>
                <th className="p-3 text-center font-medium">{t("admin.gov.roleSuperAdmin")}</th>
              </tr>
            </thead>
            <tbody>
              {RACI.map((r) => (
                <tr key={r.key} className="border-border/60 border-b last:border-0">
                  <td className="p-3 align-middle font-medium">{t(r.key)}</td>
                  {[r.editor, r.focal, r.entityAdmin, r.superAdmin].map((c, i) => (
                    <td key={i} className="p-3 text-center align-middle">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                          c === "A"
                            ? "bg-coral text-white"
                            : c === "R"
                              ? "bg-coral/15 text-coral-ink"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {c}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
