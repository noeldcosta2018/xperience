import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canImport } from "@/lib/access/can";
import { listBatches } from "@/lib/import/queries";
import { createBatch } from "@/lib/import/actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n/server";

export default async function ImportPage() {
  const ctx = await getSessionContext();
  if (!ctx || !canImport(ctx.roleName)) redirect("/");

  const { t } = await getI18n();
  const batches = await listBatches();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t("admin.import.title")}</h1>

      <section className="bg-card rounded-lg border p-5">
        <h2 className="mb-1 text-sm font-semibold tracking-wide uppercase">{t("admin.import.upload")}</h2>
        <p className="text-muted-foreground mb-4 text-xs">
          {t("admin.import.uploadHint")}
        </p>
        <form action={createBatch} className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <label className="text-sm font-medium" htmlFor="file">{t("admin.import.file")}</label>
            <input
              id="file"
              name="file"
              type="file"
              accept=".csv,.xlsx"
              required
              data-testid="import-file"
              className="text-sm"
            />
          </div>
          <div className="grid gap-1.5">
            <label className="text-sm font-medium" htmlFor="source">{t("admin.import.source")}</label>
            <Input id="source" name="source" placeholder={t("admin.import.sourcePlaceholder")} className="w-48" />
          </div>
          <Button type="submit" data-testid="upload">{t("admin.import.uploadCta")}</Button>
        </form>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold tracking-wide uppercase">{t("admin.import.batches")}</h2>
        {batches.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t("admin.import.noImports")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {batches.map((b) => (
              <li key={b.id}>
                <Link
                  href={`/import/${b.id}`}
                  className="bg-card hover:border-primary/40 flex items-center justify-between rounded-lg border p-4 text-sm"
                >
                  <span className="font-medium">{b.fileName}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">{b.rowCount} {t("admin.import.rows")}</span>
                    <Badge variant="secondary">{b.status}</Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
