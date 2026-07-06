import Link from "next/link";
import { redirect } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { listOpportunities } from "@/lib/marketplace/queries";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Talent marketplace · Xperience" };

const STATUS_STYLE: Record<string, string> = {
  OPEN: "bg-emerald-600/10 text-emerald-700",
  CLOSED: "bg-muted text-muted-foreground",
  FILLED: "bg-coral/12 text-coral-ink",
};

export default async function MarketplacePage() {
  // The marketplace belongs to Qatar Foundation, the main entity.
  const ctx = await getSessionContext();
  if (!ctx || !ctx.entityIsMain) redirect("/directory");
  const [{ t }, opportunities] = await Promise.all([getI18n(), listOpportunities()]);
  const canPost = canEditProfiles(ctx.roleName);

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="xp-serif text-3xl font-medium tracking-tight">{t("mkt.title")}</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm">{t("mkt.intro")}</p>
        </div>
        {canPost && (
          <Link href="/marketplace/new" className={buttonVariants({ className: "rounded-full" })}>
            {t("mkt.post")}
          </Link>
        )}
      </header>

      {opportunities.length === 0 ? (
        <p className="border-border text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm">
          {t("mkt.empty")}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {opportunities.map((o) => (
            <Link
              key={o.id}
              href={`/marketplace/${o.id}`}
              className="bg-card border-border hover:border-coral/40 flex flex-col gap-3 rounded-2xl border p-5 transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                  {t(`mkt.type.${o.type}`)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[o.status]}`}
                >
                  {t(`mkt.status.${o.status}`)}
                </span>
              </div>
              <h2 className="text-lg leading-snug font-medium">{o.title}</h2>
              <p className="text-muted-foreground text-xs">{o.entityName}</p>
              {o.expertise.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {o.expertise.slice(0, 4).map((e) => (
                    <span
                      key={e}
                      className="border-border text-muted-foreground rounded-full border px-2 py-0.5 text-xs"
                    >
                      {e}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-auto flex items-center gap-2 pt-1">
                <Badge className="bg-turquoise/12 text-turquoise-ink">
                  {o.matchCount} {t("mkt.candidates")}
                </Badge>
                {o.commitment && (
                  <span className="text-muted-foreground text-xs">{o.commitment}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
