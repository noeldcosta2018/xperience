import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { getThemeDashboard } from "@/lib/themes/queries";
import { ThemeSummary } from "@/components/themes/ThemeSummary";
import { Portrait } from "@/components/directory/Portrait";

export default async function ThemeDashboardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { t } = await getI18n();
  const d = await getThemeDashboard(id);
  if (!d) notFound();

  const maxExp = Math.max(1, ...d.topExpertise.map((e) => e.count));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/themes"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
        >
          <ArrowLeft className="xp-flip-rtl h-4 w-4" aria-hidden />
          {t("themes.back")}
        </Link>
        <h1 className="xp-serif mt-3 text-3xl font-medium tracking-tight">{d.name}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{d.category}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label={t("themes.statExperts")} value={String(d.peopleCount)} />
        <StatTile label={t("themes.statOrgs")} value={String(d.orgCount)} />
        <StatTile label={t("themes.statEngagements")} value={String(d.interactions)} />
        <StatTile label={t("themes.statCoverage")} value={`${d.localCount} / ${d.intlCount}`} />
      </div>

      <ThemeSummary key={d.id} tagId={d.id} />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="bg-card border-border rounded-xl border p-6">
          <h2 className="mb-4 text-sm font-medium">{t("themes.topExpertise")}</h2>
          {d.topExpertise.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("themes.noPeople")}</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {d.topExpertise.map((e) => (
                <div key={e.name} className="flex items-center gap-3">
                  <span className="text-foreground/90 w-36 shrink-0 truncate text-sm">{e.name}</span>
                  <span className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                    <span
                      className="bg-coral block h-full rounded-full"
                      style={{ width: `${(e.count / maxExp) * 100}%` }}
                    />
                  </span>
                  <span className="text-muted-foreground w-6 text-end text-xs tabular-nums">
                    {e.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-card border-border rounded-xl border p-6">
          <h2 className="mb-4 text-sm font-medium">{t("themes.topExperts")}</h2>
          {d.topPeople.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t("themes.noPeople")}</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {d.topPeople.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/people/${p.id}`}
                    className="hover:bg-muted -mx-2 flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors"
                  >
                    <Portrait
                      name={p.fullName}
                      gender={p.gender}
                      id={p.id}
                      photoUrl={p.photoUrl}
                      className="h-9 w-9"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {p.honorific ? `${p.honorific} ` : ""}
                        {p.fullName}
                      </span>
                      <span className="text-muted-foreground block truncate text-xs">
                        {[p.role, p.org].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card border-border rounded-xl border p-4">
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-muted-foreground mt-1 text-[11px] tracking-wide uppercase">{label}</p>
    </div>
  );
}
