import Link from "next/link";
import { notFound } from "next/navigation";
import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { canEditProfiles, canAddInteractions } from "@/lib/access/can";
import { getOpportunity } from "@/lib/marketplace/queries";
import { regenerateMatches, setOpportunityStatus } from "@/lib/marketplace/actions";
import { MatchStatusSelect } from "@/components/marketplace/MatchStatusSelect";
import { ContactActions } from "@/components/directory/ContactActions";
import { ValidationBadge } from "@/components/validation/ValidationBadge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Opportunity · Xperience" };

function fmtDate(d: Date | null): string {
  return d ? new Date(d).toISOString().slice(0, 10) : "";
}

export default async function OpportunityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ t }, ctx, o] = await Promise.all([getI18n(), getSessionContext(), getOpportunity(id)]);
  if (!o) notFound();
  const canManage = ctx ? canEditProfiles(ctx.roleName) : false;
  const canWork = ctx ? canAddInteractions(ctx.roleName) : false;

  const valLabels = {
    VERIFIED: t("validation.status.VERIFIED"),
    NEEDS_UPDATE: t("validation.status.NEEDS_UPDATE"),
    UNVERIFIED: t("validation.status.UNVERIFIED"),
  } as const;

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <Link href="/marketplace" className="text-muted-foreground text-xs hover:underline">
          ← {t("mkt.title")}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-[11px] font-semibold tracking-wider uppercase">
                {t(`mkt.type.${o.type}`)}
              </span>
              <Badge className="bg-muted text-muted-foreground">{t(`mkt.status.${o.status}`)}</Badge>
            </div>
            <h1 className="xp-serif text-3xl font-medium tracking-tight">{o.title}</h1>
            <p className="text-muted-foreground text-sm">
              {o.qfEntity.name}
              {o.commitment ? ` · ${o.commitment}` : ""}
              {o.startDate ? ` · ${fmtDate(o.startDate)}` : ""}
              {o.endDate ? ` → ${fmtDate(o.endDate)}` : ""}
            </p>
          </div>
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <form action={regenerateMatches.bind(null, o.id)}>
                <Button type="submit" variant="outline" size="sm" className="rounded-full">
                  {t("mkt.regenerate")}
                </Button>
              </form>
              {o.status !== "OPEN" ? (
                <form action={setOpportunityStatus.bind(null, o.id)}>
                  <input type="hidden" name="status" value="OPEN" />
                  <Button type="submit" variant="outline" size="sm" className="rounded-full">
                    {t("mkt.reopen")}
                  </Button>
                </form>
              ) : (
                <form action={setOpportunityStatus.bind(null, o.id)}>
                  <input type="hidden" name="status" value="CLOSED" />
                  <Button type="submit" variant="outline" size="sm" className="rounded-full">
                    {t("mkt.close")}
                  </Button>
                </form>
              )}
            </div>
          )}
        </div>
        {o.description && <p className="text-foreground/90 max-w-2xl text-sm leading-relaxed">{o.description}</p>}
        {o.expertise.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {o.expertise.map((e) => (
              <span
                key={e.expertise.id}
                className="border-coral/30 bg-coral/[0.05] text-coral-ink rounded-full border px-2.5 py-0.5 text-xs"
              >
                {e.expertise.name}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* Ranked candidates */}
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold">
          {t("mkt.matchedCandidates")} ({o.matches.length})
        </h2>
        {o.matches.length === 0 ? (
          <p className="border-border text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
            {t("mkt.noMatches")}
          </p>
        ) : (
          <div className="bg-card border-border overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground border-border border-b text-start text-[11px] tracking-wider uppercase">
                  <th className="p-3 font-medium">{t("mkt.candidate")}</th>
                  <th className="p-3 font-medium">{t("mkt.fit")}</th>
                  <th className="p-3 font-medium">{t("mkt.why")}</th>
                  <th className="p-3 font-medium">{t("mkt.reachOut")}</th>
                  <th className="p-3 font-medium">{t("mkt.stage")}</th>
                </tr>
              </thead>
              <tbody>
                {o.matches.map((m) => (
                  <tr key={m.id} className="border-border/60 border-b align-middle last:border-0">
                    <td className="p-3">
                      <Link href={`/people/${m.person.id}`} className="font-medium hover:underline">
                        {m.person.honorific ? `${m.person.honorific} ` : ""}
                        {m.person.fullName}
                      </Link>
                      <div className="mt-1 flex items-center gap-2">
                        <ValidationBadge status={m.person.validationStatus} labels={valLabels} />
                        {m.person.openToEngage && (
                          <span className="text-[11px] text-emerald-700">{t("mkt.openToEngage")}</span>
                        )}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="bg-muted h-1.5 w-14 overflow-hidden rounded-full">
                          <div className="bg-coral h-full" style={{ width: `${m.score}%` }} />
                        </div>
                        <span className="text-xs font-semibold tabular-nums">{m.score}%</span>
                      </div>
                    </td>
                    <td className="text-muted-foreground max-w-xs p-3 text-xs">{m.rationale}</td>
                    <td className="p-3">
                      <ContactActions
                        email={m.person.primaryEmail}
                        phone={m.person.phone}
                        linkedinUrl={m.person.linkedinUrl}
                      />
                    </td>
                    <td className="p-3">
                      {canWork ? (
                        <MatchStatusSelect matchId={m.id} status={m.status} />
                      ) : (
                        <span className="text-muted-foreground text-xs">
                          {t(`mkt.matchStatus.${m.status}`)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
