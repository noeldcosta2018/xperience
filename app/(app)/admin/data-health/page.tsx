import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { getDataHealth } from "@/lib/quality/benchmarks";

export const metadata = { title: "Data health · Xperience" };

export default async function DataHealthPage() {
  const [{ t }, ctx] = await Promise.all([getI18n(), getSessionContext()]);
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  const h = await getDataHealth(viewer);
  const distMax = Math.max(1, ...h.distribution.map((d) => d.count));

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("dq.title")}</h1>
        <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm">{t("dq.intro")}</p>
      </header>

      {/* Benchmarks */}
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold">{t("dq.benchmarksTitle")}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {h.benchmarks.map((b) => (
            <div key={b.key} className="bg-card border-border rounded-xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium">{t(`dq.metric.${b.key}`)}</p>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    b.meets ? "bg-emerald-600/10 text-emerald-700" : "bg-amber-600/10 text-amber-700"
                  }`}
                >
                  {b.meets ? t("dq.meets") : t("dq.below")}
                </span>
              </div>
              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tabular-nums">{b.actual}%</span>
                <span className="text-muted-foreground text-xs">
                  {t("dq.target")} {b.target}%
                </span>
              </div>
              <div className="bg-muted relative mt-2 h-2 overflow-hidden rounded-full">
                <div
                  className={`h-full rounded-full ${b.meets ? "bg-emerald-600" : "bg-amber-500"}`}
                  style={{ width: `${Math.min(100, b.actual)}%` }}
                />
                <div
                  className="bg-foreground/60 absolute top-0 h-full w-0.5"
                  style={{ insetInlineStart: `${Math.min(100, b.target)}%` }}
                  aria-hidden
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Completeness distribution */}
        <section className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-5 sm:p-6">
          <div>
            <h2 className="text-sm font-semibold">{t("dq.distributionTitle")}</h2>
            <p className="text-muted-foreground mt-1 text-xs">{t("dq.distributionIntro")}</p>
          </div>
          <div className="flex flex-col gap-2.5">
            {h.distribution.map((d) => (
              <div key={d.bucket} className="flex items-center gap-3">
                <span className="text-muted-foreground w-16 shrink-0 text-xs tabular-nums">{d.bucket}%</span>
                <div className="bg-muted relative h-2.5 flex-1 overflow-hidden rounded-full">
                  <div
                    className="bg-coral h-full rounded-full"
                    style={{ width: `${Math.round((d.count / distMax) * 100)}%` }}
                  />
                </div>
                <span className="text-muted-foreground w-10 shrink-0 text-end text-xs tabular-nums">
                  {d.count}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Field coverage */}
        <section className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-5 sm:p-6">
          <div>
            <h2 className="text-sm font-semibold">{t("dq.dimensionTitle")}</h2>
            <p className="text-muted-foreground mt-1 text-xs">{t("dq.dimensionIntro")}</p>
          </div>
          <div className="flex flex-col gap-2.5">
            {h.dimensionFill.map((d) => (
              <div key={d.key} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-sm">{t(`validation.dim.${d.key}`)}</span>
                <div className="bg-muted relative h-2 flex-1 overflow-hidden rounded-full">
                  <div className="bg-turquoise h-full rounded-full" style={{ width: `${d.pct}%` }} />
                </div>
                <span className="text-muted-foreground w-10 shrink-0 text-end text-xs tabular-nums">{d.pct}%</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
