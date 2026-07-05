import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { getSessionContext } from "@/lib/auth/session";
import { canImport } from "@/lib/access/can";
import { getBatch } from "@/lib/import/queries";
import {
  analyzeBatch,
  commitBatch,
  saveMapping,
  setRowResolution,
} from "@/lib/import/actions";
import { SYSTEM_FIELDS } from "@/lib/import/mapping";
import { Button, buttonVariants } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

const STEPS = ["MAPPING", "VALIDATING", "READY", "COMMITTED"] as const;

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}
function field(json: Prisma.JsonValue | null, key: string): string {
  if (json && typeof json === "object" && !Array.isArray(json)) {
    const v = (json as Record<string, unknown>)[key];
    return v == null ? "" : String(v);
  }
  return "";
}

export default async function ImportBatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getSessionContext();
  if (!ctx || !canImport(ctx.roleName)) redirect("/");

  const { t } = await getI18n();
  const batch = await getBatch(id);
  if (!batch) notFound();

  const currentStep = STEPS.indexOf(batch.status as (typeof STEPS)[number]);
  const STEP_LABEL: Record<string, string> = {
    MAPPING: t("admin.import.stepMapColumns"),
    VALIDATING: t("admin.import.stepValidate"),
    READY: t("admin.import.stepMatchResolve"),
    COMMITTED: t("admin.import.stepCommit"),
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">{batch.fileName}</h1>
        <p className="text-muted-foreground text-sm">
          {batch.rowCount} {t("admin.import.rows")}{batch.source ? ` · ${batch.source}` : ""}
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex flex-wrap gap-2 text-xs">
        {STEPS.map((s, i) => (
          <span
            key={s}
            className={`rounded-full px-3 py-1 ${
              i <= currentStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            {STEP_LABEL[s]}
          </span>
        ))}
      </div>

      {/* Step: map columns */}
      {batch.status === "MAPPING" && (
        <form action={saveMapping.bind(null, batch.id)} className="bg-card flex flex-col gap-4 rounded-lg border p-5">
          <h2 className="text-sm font-semibold tracking-wide uppercase">{t("admin.import.stepMapColumns")}</h2>
          {SYSTEM_FIELDS.map((f) => {
            const guess = batch.headers.find((h) => norm(h) === norm(f.key) || norm(h) === norm(f.label)) ?? "";
            return (
              <div key={f.key} className="flex items-center gap-3 text-sm">
                <label className="w-40 font-medium" htmlFor={`map_${f.key}`}>
                  {f.label}
                  {"required" in f && f.required && <span className="text-destructive"> *</span>}
                </label>
                <select
                  id={`map_${f.key}`}
                  name={`map_${f.key}`}
                  defaultValue={guess}
                  className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
                >
                  <option value="">{t("admin.import.unmapped")}</option>
                  {batch.headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            );
          })}
          <div>
            <Button type="submit" data-testid="save-mapping">{t("admin.import.saveMapping")}</Button>
          </div>
        </form>
      )}

      {/* Step: validate + match */}
      {batch.status === "VALIDATING" && (
        <div className="bg-card rounded-lg border p-5">
          <p className="text-muted-foreground mb-3 text-sm">{t("admin.import.columnsMapped")}</p>
          <form action={analyzeBatch.bind(null, batch.id)}>
            <Button type="submit" data-testid="analyze">{t("admin.import.validateAndMatch")}</Button>
          </form>
        </div>
      )}

      {/* Step: resolve + commit */}
      {batch.status === "READY" && (
        <div className="flex flex-col gap-4">
          <div className="text-muted-foreground flex gap-4 text-sm">
            <span>{batch.matchedCount} {t("admin.import.matched")}</span>
            <span>{batch.newCount} {t("admin.import.new")}</span>
            <span>{batch.duplicateCount} {t("admin.import.duplicatesToResolve")}</span>
          </div>
          <p className="border-coral/25 bg-coral/[0.05] text-foreground/80 rounded-lg border p-2.5 text-xs">
            {t("admin.import.crossEntityNote")}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-muted-foreground text-start text-xs uppercase">
                <tr>
                  <th className="p-2">{t("admin.import.colName")}</th>
                  <th className="p-2">{t("admin.import.colEmail")}</th>
                  <th className="p-2">{t("admin.import.colMatch")}</th>
                  <th className="p-2">{t("admin.import.colIssue")}</th>
                  <th className="p-2">{t("admin.import.colResolution")}</th>
                </tr>
              </thead>
              <tbody>
                {batch.rows.map((row) => (
                  <tr key={row.id} data-testid="resolve-row" className="border-t">
                    <td className="p-2">{field(row.mappedData, "fullName") || t("admin.import.notSet")}</td>
                    <td className="p-2">{field(row.mappedData, "primaryEmail") || t("admin.import.notSet")}</td>
                    <td className="p-2">
                      {row.matchConfidence ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="text-coral-ink font-medium">
                            {Math.round(row.matchConfidence * 100)}
                            {t("admin.import.matchSuffix")}
                          </span>
                          {row.match && (
                            <span className="text-muted-foreground text-[11px]">
                              {row.match.name}
                              {row.match.entityName && (
                                <span className="bg-muted ms-1 rounded px-1 py-0.5">{row.match.entityName}</span>
                              )}
                            </span>
                          )}
                        </div>
                      ) : (
                        t("admin.import.rowNew")
                      )}
                    </td>
                    <td className="p-2">
                      {row.error ? <span className="text-destructive">{row.error}</span> : t("admin.import.ok")}
                    </td>
                    <td className="p-2">
                      <form action={setRowResolution.bind(null, row.id, batch.id)} className="flex items-center gap-1">
                        <select
                          name="resolution"
                          defaultValue={row.resolution}
                          className="border-input h-8 rounded-md border bg-transparent px-2 text-xs"
                        >
                          <option value="PENDING">{t("admin.import.resPending")}</option>
                          <option value="LINK">{t("admin.import.resLink")}</option>
                          <option value="CREATE_NEW">{t("admin.import.resCreateNew")}</option>
                          <option value="SKIP">{t("admin.import.resSkip")}</option>
                        </select>
                        <button type="submit" className="text-xs underline">{t("admin.import.setRow")}</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <form action={commitBatch.bind(null, batch.id)}>
            <Button type="submit" data-testid="commit">{t("admin.import.commit")}</Button>
          </form>
        </div>
      )}

      {/* Step: committed */}
      {batch.status === "COMMITTED" && (
        <div className="bg-card rounded-lg border p-5" data-testid="commit-summary">
          <h2 className="mb-2 text-lg font-semibold">{t("admin.import.committed")}</h2>
          <p className="text-muted-foreground text-sm">
            {batch.newCount} {t("admin.import.committedSummaryPrefix")} {batch.matchedCount} {t("admin.import.committedSummarySuffix")}
          </p>
          <Link href="/people" className={`mt-3 ${buttonVariants({ variant: "outline" })}`}>
            {t("admin.import.viewPeople")}
          </Link>
        </div>
      )}
    </div>
  );
}
