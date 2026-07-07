import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { getOperationalAnalytics } from "@/lib/insights/queries";
import { getPortfolioGaps } from "@/lib/insights/gaps";
import { getEntityDashboards } from "@/lib/insights/entities";
import { getEntityRelationships } from "@/lib/insights/relationships";
import { getOperationalBreakdowns } from "@/lib/insights/operational";
import { ExecutiveBriefing } from "@/components/insights/ExecutiveBriefing";
import { ScrollReveal } from "@/components/insights/ScrollReveal";
import {
  EngagementArea,
  RankBars,
  CoverageDonut,
  RingGauge,
  StatusDonut,
} from "@/components/insights/Charts";
import { EntityTable } from "@/components/insights/EntityTable";

export const metadata = { title: "Insights · Xperience" };

function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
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
    <section className="xp-reveal bg-card border-border flex flex-col gap-4 rounded-2xl border p-5 sm:p-6">
      <h2 className="text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ es?: string; ed?: string }>;
}) {
  const [{ t }, a, gaps, entities, ops, rels] = await Promise.all([
    getI18n(),
    getOperationalAnalytics(),
    getPortfolioGaps(),
    getEntityDashboards(),
    getOperationalBreakdowns(),
    getEntityRelationships(),
  ]);

  // Per-entity comparison: a sortable table across the five metrics. Each cell
  // gets a proportional bar normalised to that column's max, so relative
  // strength reads at a glance without an unreadable 80-series radar.
  const entityCols = [
    { key: "users", label: t("insights.teamCol") },
    { key: "interactions", label: t("insights.engagementsCol") },
    { key: "opportunities", label: t("insights.opportunitiesCol") },
    { key: "positions", label: t("insights.positionsCol") },
    { key: "tasks", label: t("insights.tasksCol") },
  ];
  const { es, ed } = await searchParams;
  const entitySort = entityCols.some((c) => c.key === es) ? (es as string) : "users";
  const entityDir: "asc" | "desc" = ed === "asc" ? "asc" : "desc";
  const entityMax = Object.fromEntries(
    entityCols.map((c) => [c.key, Math.max(1, ...entities.map((e) => Number(e[c.key as keyof typeof e])))]),
  );
  const entityRows = [...entities].sort((x, y) => {
    const dx = Number(x[entitySort as keyof typeof x]);
    const dy = Number(y[entitySort as keyof typeof y]);
    return entityDir === "asc" ? dx - dy : dy - dx;
  });

  const attention: { key: string; value: number }[] = [
    { key: "insights.attn.unverified", value: a.attention.unverified },
    { key: "insights.attn.needsUpdate", value: a.attention.needsUpdate },
    { key: "insights.attn.missingContact", value: a.attention.missingContact },
    { key: "insights.attn.openPositions", value: a.attention.openPositions },
  ].filter((x) => x.value > 0);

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
            <p className="text-muted-foreground mb-1 text-xs">{t("insights.last12Months")}</p>
            <EngagementArea months={a.engagement.months} />
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.byType")}</p>
            <RankBars
              rows={a.engagement.byType.map((r) => ({ name: titleCase(r.name), count: r.count }))}
              empty={t("insights.noEngagement")}
            />
          </div>
        </Section>

        {/* Coverage */}
        <Section title={t("insights.coverageTitle")}>
          <div>
            <p className="text-muted-foreground mb-1 text-xs">{t("insights.byLocation")}</p>
            <CoverageDonut
              segments={[
                { name: t("insights.local"), value: a.coverage.local },
                { name: t("insights.international"), value: a.coverage.international },
              ]}
            />
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.topRegions")}</p>
            <RankBars rows={a.coverage.topRegions} empty={t("insights.noData")} />
          </div>
        </Section>

        {/* Themes + expertise */}
        <Section title={t("insights.topThemes")}>
          <RankBars rows={a.coverage.topThemes} empty={t("insights.noData")} />
        </Section>

        <Section title={t("insights.topExpertise")}>
          <RankBars rows={a.coverage.topExpertise} empty={t("insights.noData")} />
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
            <RankBars rows={a.succession.byStage} empty={t("insights.noPositions")} />
          </div>
        </Section>

        <Section title={t("insights.qualityTitle")}>
          <div className="grid grid-cols-2 gap-3">
            <div className="border-border rounded-xl border p-2">
              <RingGauge value={a.quality.avgCompleteness} label={t("insights.avgCompleteness")} />
            </div>
            <div className="border-border rounded-xl border p-2">
              <RingGauge value={a.quality.verifiedPct} label={t("insights.validatedShare")} />
            </div>
          </div>
        </Section>
      </div>

      {/* Operational areas: tasks, marketplace, projects */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title={t("insights.tasksTitle")}>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-semibold tabular-nums">{ops.tasks.total}</span>
            <span className="text-muted-foreground text-xs">{t("insights.totalTasks")}</span>
          </div>
          <div>
            <p className="text-muted-foreground mb-1 text-xs">{t("insights.byStatus")}</p>
            <StatusDonut
              segments={ops.tasks.byStatus
                .filter((s) => s.count > 0)
                .map((s) => ({ name: t(`tasks.status${s.key}`), value: s.count }))}
            />
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.byPriority")}</p>
            <RankBars
              rows={ops.tasks.byPriority.map((s) => ({ name: t(`tasks.priority${s.key}`), count: s.count }))}
              empty={t("insights.noTasks")}
            />
          </div>
        </Section>

        <Section title={t("insights.marketplaceTitle")}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t("insights.openOpps")} value={ops.marketplace.open} />
            <Stat label={t("insights.candidatesMatched")} value={ops.marketplace.candidates} />
          </div>
          <div>
            <p className="text-muted-foreground mb-1 text-xs">{t("insights.byOppType")}</p>
            <StatusDonut
              segments={ops.marketplace.byType
                .filter((s) => s.count > 0)
                .map((s) => ({ name: t(`mkt.type.${s.key}`), value: s.count }))}
            />
          </div>
          <div>
            <p className="text-muted-foreground mb-2 text-xs">{t("insights.matchPipeline")}</p>
            <RankBars
              rows={ops.marketplace.byStage.map((s) => ({ name: t(`mkt.matchStatus.${s.key}`), count: s.count }))}
              empty={t("insights.noOpps")}
            />
          </div>
        </Section>

        <Section title={t("insights.projectsTitle")}>
          <div className="grid grid-cols-2 gap-3">
            <Stat label={t("insights.activeProjects")} value={ops.projects.active} />
            <Stat label={t("insights.totalProjects")} value={ops.projects.total} />
          </div>
          <div>
            <p className="text-muted-foreground mb-1 text-xs">{t("insights.byStatus")}</p>
            <StatusDonut
              segments={ops.projects.byStatus
                .filter((s) => s.count > 0)
                .map((s) => ({ name: t(`proj.status.${s.key}`), value: s.count }))}
            />
          </div>
        </Section>
      </div>

      {/* Portfolio gaps (skill-gap analysis) */}
      <Section title={t("insights.gapsTitle")}>
        <p className="text-muted-foreground -mt-1 text-xs">{t("insights.gapsIntro")}</p>
        {gaps.leastCoveredThemes.length === 0 && gaps.expertiseGaps.length === 0 ? (
          <p className="text-muted-foreground text-sm">{t("insights.noGaps")}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <p className="text-muted-foreground mb-1 text-xs">{t("insights.leastCovered")}</p>
              <RankBars rows={gaps.leastCoveredThemes} empty={t("insights.noData")} />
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

      {/* Per-entity comparison */}
      <Section title={t("insights.byEntityTitle")}>
        <div id="by-entity" className="flex scroll-mt-24 flex-col gap-3">
          <p className="text-muted-foreground -mt-1 text-xs">{t("insights.compareEntities")}</p>
          <EntityTable
            rows={entityRows}
            cols={entityCols}
            maxes={entityMax}
            sortKey={entitySort}
            dir={entityDir}
            entityLabel={t("insights.entity")}
          />
        </div>
      </Section>

      {/* Relationships: which orgs + experts each entity is connected to */}
      <Section title={t("insights.relTitle")}>
        <p className="text-muted-foreground -mt-1 text-xs">{t("insights.relIntro")}</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {rels.map((e) => (
            <div key={e.id} className="border-border flex flex-col gap-4 rounded-xl border p-4">
              <h3 className="text-sm font-semibold">{e.name}</h3>

              <div>
                <p className="text-muted-foreground mb-1.5 text-[11px] tracking-wider uppercase">
                  {t("insights.orgsEngaged")}
                </p>
                {e.organizations.length ? (
                  <div className="flex flex-col gap-0.5">
                    {e.organizations.map((o) => (
                      <Link
                        key={o.id}
                        href={`/organizations/${o.id}`}
                        className="hover:bg-surface-muted flex items-center justify-between gap-2 rounded-md px-2 py-1 text-sm transition-colors"
                      >
                        <span className="truncate">{o.name}</span>
                        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">{o.count}</span>
                      </Link>
                    ))}
                    {e.orgCount > e.organizations.length && (
                      <span className="text-muted-foreground px-2 pt-1 text-xs">
                        +{e.orgCount - e.organizations.length} {t("insights.moreCount")}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">{t("insights.noRelYet")}</p>
                )}
              </div>

              <div>
                <p className="text-muted-foreground mb-1.5 text-[11px] tracking-wider uppercase">
                  {t("insights.expertsConnected")}
                </p>
                {e.experts.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {e.experts.map((x) => (
                      <Link
                        key={x.id}
                        href={`/people/${x.id}`}
                        className="border-border hover:border-coral/40 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors"
                      >
                        {x.name}
                        <span className="text-coral-ink/70 text-[10px]">
                          {t(`insights.via${x.via.charAt(0).toUpperCase()}${x.via.slice(1)}`)}
                        </span>
                      </Link>
                    ))}
                    {e.expertCount > e.experts.length && (
                      <span className="text-muted-foreground inline-flex items-center px-1 text-xs">
                        +{e.expertCount - e.experts.length} {t("insights.moreCount")}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">{t("insights.noRelYet")}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <ScrollReveal />
    </div>
  );
}
