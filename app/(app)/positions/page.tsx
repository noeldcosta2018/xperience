import Link from "next/link";
import { Building2, Users } from "lucide-react";
import { listPositions } from "@/lib/succession/queries";
import { getSessionContext } from "@/lib/auth/session";
import { canRegisterPositions } from "@/lib/access/can";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/PageHeader";
import { getI18n } from "@/lib/i18n/server";

export default async function PositionsPage() {
  const [positions, ctx, { t }] = await Promise.all([
    listPositions(),
    getSessionContext(),
    getI18n(),
  ]);
  const canRegister = ctx ? canRegisterPositions(ctx.roleName) : false;

  const TYPE_LABEL: Record<string, string> = {
    BOARD_SEAT: t("pos.typeBoardSeat"),
    LEADERSHIP: t("pos.typeLeadership"),
    ADVISORY: t("pos.typeAdvisory"),
    OTHER: t("pos.typeOther"),
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t("pos.registered")}
        subtitle={t("pos.listSubtitle")}
        action={
          canRegister && (
            <Link href="/positions/new" className={buttonVariants({ className: "rounded-full" })}>
              {t("pos.registerPosition")}
            </Link>
          )
        }
      />

      {positions.length === 0 ? (
        <p className="text-muted-foreground">{t("pos.noPositions")}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {positions.map((p) => (
            <li key={p.id}>
              <Link
                href={`/positions/${p.id}`}
                className="xp-result-card bg-card hover:border-coral/50 flex flex-col gap-3 rounded-xl border p-5 transition-colors duration-200"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="font-medium">{p.title}</span>
                  <Badge variant="secondary">{t(`pos.status${p.status}`)}</Badge>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="outline">{TYPE_LABEL[p.type] ?? p.type}</Badge>
                  <span className="text-coral-ink ml-auto inline-flex items-center gap-1.5 font-medium">
                    <Users className="h-3.5 w-3.5" aria-hidden />
                    {p._count.mappings}{" "}
                    {p._count.mappings === 1
                      ? t("pos.candidateSingular")
                      : t("pos.candidatePlural")}
                  </span>
                </div>
                <div className="border-border text-muted-foreground flex items-center gap-1.5 border-t pt-3 text-xs">
                  <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  {t("pos.requestedBy")}
                  <span className="text-foreground font-medium">{p.qfEntity.name}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
