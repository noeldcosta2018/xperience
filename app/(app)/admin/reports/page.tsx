import { getI18n } from "@/lib/i18n/server";
import { requireSuperAdmin } from "@/lib/auth/session";
import { REPORT_TYPES } from "@/lib/reports/csv";
import { Download } from "lucide-react";

export const metadata = { title: "Reports · Xperience" };

export default async function ReportsPage() {
  await requireSuperAdmin();
  const { t } = await getI18n();
  const standards = ["rep.standard1", "rep.standard2", "rep.standard3", "rep.standard4"];

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("rep.title")}</h1>
        <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm">{t("rep.intro")}</p>
      </header>

      {/* Standard reports */}
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold">{t("rep.templatesTitle")}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {REPORT_TYPES.map((type) => (
            <div key={type} className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-5">
              <div>
                <p className="font-medium">{t(`rep.report.${type}`)}</p>
                <p className="text-muted-foreground mt-1 text-sm">{t(`rep.reportDesc.${type}`)}</p>
              </div>
              <a
                href={`/api/reports/${type}`}
                download
                className="border-border hover:border-coral/40 text-coral-ink mt-auto inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors"
              >
                <Download className="h-4 w-4" aria-hidden />
                {t("rep.download")}
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Operating model */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold">{t("rep.standardsTitle")}</h2>
          <p className="text-muted-foreground mt-1 text-xs">{t("rep.standardsIntro")}</p>
        </div>
        <ul className="flex flex-col gap-2.5">
          {standards.map((s) => (
            <li key={s} className="flex gap-2.5 text-sm leading-relaxed">
              <span className="bg-coral mt-2 h-1.5 w-1.5 shrink-0 rounded-full" aria-hidden />
              <span className="text-foreground/90">{t(s)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
