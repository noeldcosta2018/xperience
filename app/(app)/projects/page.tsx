import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles } from "@/lib/access/can";
import { listProjects } from "@/lib/projects/queries";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Projects · Xperience" };

const STATUS_STYLE: Record<string, string> = {
  PLANNING: "bg-muted text-muted-foreground",
  ACTIVE: "bg-emerald-600/10 text-emerald-700",
  ON_HOLD: "bg-amber-600/10 text-amber-700",
  COMPLETED: "bg-turquoise/12 text-turquoise-ink",
};

export default async function ProjectsPage() {
  const [{ t }, ctx, projects] = await Promise.all([
    getI18n(),
    getSessionContext(),
    listProjects(),
  ]);
  const canCreate = ctx ? canEditProfiles(ctx.roleName) : false;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="xp-serif text-3xl font-medium tracking-tight">{t("proj.title")}</h1>
          <p className="text-muted-foreground mt-2 max-w-2xl text-sm">{t("proj.intro")}</p>
        </div>
        {canCreate && (
          <Link href="/projects/new" className={buttonVariants({ className: "rounded-full" })}>
            {t("proj.new")}
          </Link>
        )}
      </header>

      {projects.length === 0 ? (
        <p className="border-border text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm">
          {t("proj.empty")}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="bg-card border-border hover:border-coral/40 flex flex-col gap-3 rounded-2xl border p-5 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="leading-snug font-medium">{p.name}</h2>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${STATUS_STYLE[p.status]}`}>
                  {t(`proj.status.${p.status}`)}
                </span>
              </div>
              <p className="text-muted-foreground text-xs">{p.entityName}</p>
              <div className="mt-auto flex items-center gap-2 pt-1">
                <Badge className="bg-muted text-muted-foreground">
                  {p.memberCount} {t("proj.membersCount")}
                </Badge>
                <Badge className="bg-muted text-muted-foreground">
                  {p.interactionCount} {t("proj.interactionsCount")}
                </Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
