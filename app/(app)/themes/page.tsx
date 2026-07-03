import Link from "next/link";
import { Users, Building2, ArrowUpRight } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { listThemes } from "@/lib/themes/queries";

export const metadata = { title: "Thematic areas · Xperience" };

export default async function ThemesPage() {
  const { t } = await getI18n();
  const themes = await listThemes();

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="xp-serif text-3xl font-medium tracking-tight">{t("themes.title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{t("themes.subtitle")}</p>
      </header>

      {themes.length === 0 ? (
        <p className="border-border text-muted-foreground rounded-xl border border-dashed py-16 text-center text-sm">
          {t("themes.noThemes")}
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {themes.map((th) => (
            <Link
              key={th.id}
              href={`/themes/${th.id}`}
              className="xp-result-card group bg-card border-border hover:border-coral/50 flex flex-col gap-3 rounded-xl border p-5 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-[15px] leading-tight font-medium">{th.name}</span>
                <ArrowUpRight className="xp-flip-rtl text-muted-foreground group-hover:text-coral-ink h-4 w-4 shrink-0 transition-transform group-hover:-translate-y-0.5" />
              </div>
              <span className="text-muted-foreground text-xs">{th.category}</span>
              <div className="text-muted-foreground mt-1 flex items-center gap-4 text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" aria-hidden />
                  <span className="tabular-nums">{th.people}</span> {t("themes.experts")}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" aria-hidden />
                  <span className="tabular-nums">{th.orgs}</span> {t("themes.orgsShort")}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
