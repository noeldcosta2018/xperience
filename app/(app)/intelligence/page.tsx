import { TalentSearch } from "@/components/intelligence/TalentSearch";
import { getI18n } from "@/lib/i18n/server";

export const metadata = {
  title: "Talent Intelligence · Xperience",
};

export default async function IntelligencePage() {
  const { t } = await getI18n();
  const suggestions = [
    t("intel.suggest1"),
    t("intel.suggest2"),
    t("intel.suggest3"),
    t("intel.suggest4"),
  ];
  return (
    <div className="flex flex-col gap-8">
      <header>
        <div className="flex items-center gap-2.5">
          <span className="bg-coral h-2 w-2" aria-hidden />
          <span className="text-muted-foreground text-xs font-medium tracking-[0.18em] uppercase">
            {t("intel.eyebrow")}
          </span>
        </div>
        <h1 className="xp-serif mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
          {t("intel.heading")}
        </h1>
        <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">{t("intel.description")}</p>
      </header>

      <TalentSearch suggestions={suggestions} />
    </div>
  );
}
