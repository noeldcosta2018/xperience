import { getI18n } from "@/lib/i18n/server";
import { requireSuperAdmin } from "@/lib/auth/session";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link2, BookMarked, FileText, BarChart3, Newspaper } from "lucide-react";

export const metadata = { title: "Integrations · Xperience" };

const CONNECTORS = [
  { name: "LinkedIn", descKey: "integ.linkedin.desc", icon: Link2, status: "available" },
  { name: "ORCID", descKey: "integ.orcid.desc", icon: BookMarked, status: "available" },
  { name: "Crossref", descKey: "integ.crossref.desc", icon: FileText, status: "available" },
  { name: "Scopus", descKey: "integ.scopus.desc", icon: BarChart3, status: "planned" },
  { name: "News & web", descKey: "integ.news.desc", icon: Newspaper, status: "planned" },
] as const;

export default async function IntegrationsPage() {
  await requireSuperAdmin();
  const { t } = await getI18n();

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("integ.title")}</h1>
        <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm">{t("integ.intro")}</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {CONNECTORS.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.name} className="bg-card border-border flex flex-col gap-3 rounded-2xl border p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="bg-muted flex h-10 w-10 items-center justify-center rounded-xl">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <p className="font-medium">{c.name}</p>
                    <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
                      {t("integ.notConnected")}
                    </p>
                  </div>
                </div>
                <Badge
                  className={
                    c.status === "available"
                      ? "bg-emerald-600/10 text-emerald-700"
                      : "bg-muted text-muted-foreground"
                  }
                >
                  {t(`integ.status.${c.status}`)}
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm">
                <span className="text-foreground/70 font-medium">{t("integ.enriches")}:</span>{" "}
                {t(c.descKey)}
              </p>
              <div className="mt-auto pt-1">
                <Button variant="outline" size="sm" disabled className="rounded-full">
                  {t("integ.configure")}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="border-border text-muted-foreground rounded-xl border border-dashed p-4 text-xs">
        {t("integ.frameworkNote")}
      </p>
    </div>
  );
}
