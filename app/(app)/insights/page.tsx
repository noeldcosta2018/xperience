import { getI18n } from "@/lib/i18n/server";
import { getOperationalAnalytics } from "@/lib/insights/queries";
import { getPortfolioGaps } from "@/lib/insights/gaps";
import { getEntityDashboards } from "@/lib/insights/entities";
import { ExecutiveBriefing } from "@/components/insights/ExecutiveBriefing";
import type { NamedCount } from "@/lib/insights/queries";

export const metadata = { title: "Insights · Xperience" };

function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

// A labelled horizontal bar in a ranked list.
function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="w-32 shrink-0 truncate text-sm" title={label}>
        {label}
      </span>
      <div className="bg-muted relative h-2 flex-1 overflow-hidden rounded-full">
        <div className="bg-coral h-full rounded-full" style={{ width: `${Math.max(pct, 4)}%` }} />
      </div>
      <span className="text-muted-foreground w-8 shrink-0 text-end text-xs tabular-nums">{value}</span>
    </div>
  );
}

function BarList({ rows, empty }: { rows: NamedCount[]; empty: string }) {
  if (!rows.length) return <p className="text-muted-foreground text-sm">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <Bar key={r.name} label={r.name} value={r.count} max={max} />
      ))}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="border-border rounded-xl border p-4">
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-muted-foreground mt-1 text-xs">{label}</p>
      {sub && <p className="text-muted-foreground/70 mt-0.5 text-[11px]">{sub}</p>}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-5 sm:p-6">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function InsightsPage() {
  const [{ t }, a, gaps, entities] = await Promise.all([
    getI18n(),
    getOperationalAnalytics(),
    getPortfolioGaps(),
    getEntityDashboards(),
  ]);

  const attention: { key: string; value: number }[] = [
    { key: "insights.attn.unverified", value: a.attention.unverified },
    { key: "insights.attn.needsUpdate", value: a.attention.needsUpdate },
    { key: "insights.attn.missingContact", value: a.attention.missingContact },
    { key: "insights.attn.openPositions", value: a.attention.openPositions },
  ].filter((x) => x.value > 0);

  const monthMax = Math.max(1, ...a.engagement.months.map((m) => m.count));

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="xp-serif text-3xl font-medium tracking-tight">{t("insights.title")}</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl text-sm">{t("insights.intro")}</p>
      </header>

      {/* Decision support: streamed executive briefing */}
      <ExecutiveBriefing />

      {/* Where to focus */}
      <Section title={t("insights.attentionTitle")}>
        {attention.length ? (
          <div className="flex flex-wrap gap-3">
            {attention.map((x) => (
              <div
                key={x.key}
                className="border-coral/25 bg-coral/[0.05] flex items-baseline gap-2 rounded-xl border px-4 py-2.5"
              >
                <span className="text-coral-ink text-xl font-semibold tabular-nums">{x.value}</span>
                <span className="text-foreground/80 text-sm">{t(x.key)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">{t("insights.allHealthy")}</p>
        )}
      </Section>

      {/* Directory */}
      <Section title={t("insights.directoryTitle")}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label={t("insights.people")} value={a.directory.people} />
          <Stat label={t("insights.organizations")} value={a.directory.organizations} />
          <Stat
            label={t("insights.verifiedProfiles")}
            value={a.directory.verified}
            sub={`${a.directory.verifiedPct}%`}
          />
          <Stat label={t("insights.openToEngage")} value={a.directory.openToEngage} />
        </div>
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Engagement */}
        <Section title={t("insights.engagementTitle")}>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{a.engagement.total}</span>
            <span className="text-muted-foreground text-xs">{t("insights.totalEngagements")}</span>
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.last12Months")}</p>
            <div className="flex h-20 items-end gap-1" aria-hidden>
              {a.engagement.months.map((m) => (
                <div
                  key={m.ym}
                  title={`${m.ym}: ${m.count}`}
                  className="bg-coral/70 hover:bg-coral min-h-[2px] flex-1 rounded-t transition-colors"
                  style={{ height: `${Math.round((m.count / monthMax) * 100)}%` }}
                />
              ))}
            </div>
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.byType")}</p>
            <BarList
              rows={a.engagement.byType.map((r) => ({ name: titleCase(r.name), count: r.count }))}
              empty={t("insights.noEngagement")}
            />
          </div>
        </Section>

        {/* Coverage */}
        <Section title={t("insights.coverageTitle")}>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.byLocation")}</p>
            <BarList
              rows={[
                { name: t("insights.local"), count: a.coverage.local },
                { name: t("insights.international"), count: a.coverage.international },
              ]}
              empty={t("insights.noData")}
            />
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.topRegions")}</p>
            <BarList rows={a.coverage.topRegions} empty={t("insights.noData")} />
          </div>
        </Section>

        {/* Themes + expertise */}
        <Section title={t("insights.topThemes")}>
          <BarList rows={a.coverage.topThemes} empty={t("insights.noData")} />
        </Section>

        <Section title={t("insights.topExpertise")}>
          <BarList rows={a.coverage.topExpertise} empty={t("insights.noData")} />
        </Section>
      </div>

      {/* Succession + quality */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title={t("insights.successionTitle")}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t("insights.openPositions")} value={a.succession.openPositions} />
            <Stat label={t("insights.candidatesMapped")} value={a.succession.candidatesMapped} />
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.pipelineByStage")}</p>
            <BarList rows={a.succession.byStage} empty={t("insights.noPositions")} />
          </div>
        </Section>

        <Section title={t("insights.qualityTitle")}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t("insights.avgCompleteness")} value={`${a.quality.avgCompleteness}%`} />
            <Stat label={t("insights.validatedShare")} value={`${a.quality.verifiedPct}%`} />
          </div>
        </Section>
      </div>

      {/* Portfolio gaps (skill-gap analysis) */}
      <Section title={t("insights.gapsTitle")}>
        <p className="text-muted-foreground -mt-1 text-xs">{t("insights.gapsIntro")}</p>
        {gaps.themeGaps.length === 0 && gaps.expertiseGaps.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t("insights.noGaps")}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <p className="text-muted-foreground mb-1 text-xs">{t("insights.thinThemes")}</p>
              {gaps.themeGaps.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t("insights.noGaps")}</p>
              ) : (
                gaps.themeGaps.map((g) => (
                  <div
                    key={g.name}
                    className="border-border flex items-center justify-between gap-3 rounded-lg border p-2.5"
                  >
                    <span className="truncate text-sm" title={g.name}>
                      {g.name}
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {g.experts} {t("insights.experts")}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          g.severity === "high"
                            ? "bg-red-600/10 text-red-700"
                            : "bg-amber-600/10 text-amber-700"
                        }`}
                      >
                        {g.severity === "high" ? t("insights.severityHigh") : t("insights.severityMedium")}
                      </span>
                    </span>
                  </div>
                ))
              )}
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-muted-foreground mb-1 text-xs">{t("insights.thinExpertise")}</p>
              {gaps.expertiseGaps.length === 0 ? (
                <p className="text-muted-foreground text-sm">{t("insights.noGaps")}</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {gaps.expertiseGaps.map((g) => (
                    <span
                      key={g.name}
                      className="border-border text-foreground/80 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
                    >
                      {g.name}
                      <span className="text-muted-foreground tabular-nums">{g.experts}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Section>

      {/* Per-entity dashboards */}
      <Section title={t("insights.byEntityTitle")}>
        <p className="text-muted-foreground -mt-1 text-xs">{t("insights.byEntityIntro")}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground border-border border-b text-start text-[11px] tracking-wider uppercase">
                <th className="p-3 font-medium">{t("insights.entity")}</th>
                <th className="p-3 text-end font-medium">{t("insights.teamCol")}</th>
                <th className="p-3 text-end font-medium">{t("insights.engagementsCol")}</th>
                <th className="p-3 text-end font-medium">{t("insights.opportunitiesCol")}</th>
                <th className="p-3 text-end font-medium">{t("insights.positionsCol")}</th>
                <th className="p-3 text-end font-medium">{t("insights.tasksCol")}</th>
                <th className="p-3 font-medium">{t("insights.focalCol")}</th>
              </tr>
            </thead>
            <tbody>
              {entities.map((e) => (
                <tr key={e.id} className="border-border/60 border-b last:border-0">
                  <td className="p-3 font-medium">{e.name}</td>
                  <td className="p-3 text-end tabular-nums">{e.users}</td>
                  <td className="p-3 text-end tabular-nums">{e.interactions}</td>
                  <td className="p-3 text-end tabular-nums">{e.opportunities}</td>
                  <td className="p-3 text-end tabular-nums">{e.positions}</td>
                  <td className="p-3 text-end tabular-nums">{e.tasks}</td>
                  <td className="text-muted-foreground p-3">{e.focalUserName ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
