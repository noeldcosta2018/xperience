import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { canValidateProfiles } from "@/lib/access/can";
import { getValidationOverview } from "@/lib/validation/queries";
import { validateProfile } from "@/lib/validation/actions";
import { ValidationBadge } from "@/components/validation/ValidationBadge";
import { Button, buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Profile validation · Xperience" };

export default async function ValidationPage() {
  const [{ t }, ctx] = await Promise.all([getI18n(), getSessionContext()]);
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  const data = await getValidationOverview(viewer);
  const canValidate = ctx ? canValidateProfiles(ctx.roleName) : false;

  const labels = {
    VERIFIED: t("validation.status.VERIFIED"),
    NEEDS_UPDATE: t("validation.status.NEEDS_UPDATE"),
    UNVERIFIED: t("validation.status.UNVERIFIED"),
  } as const;

  const tiles = [
    { label: t("validation.verifiedCount"), value: data.counts.verified },
    { label: t("validation.needsUpdateCount"), value: data.counts.needsUpdate },
    { label: t("validation.unverifiedCount"), value: data.counts.unverified },
    { label: t("validation.avgCompleteness"), value: `${data.counts.avgCompleteness}%` },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">{t("validation.title")}</h1>
        <p className="text-muted-foreground mt-1.5 max-w-2xl text-sm">{t("validation.intro")}</p>
      </header>

      {/* Coverage */}
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold">{t("validation.coverageTitle")}</h2>
        <div className="bg-card border-border flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center sm:gap-8">
          <div className="shrink-0">
            <p className="text-coral-ink text-4xl font-semibold tabular-nums">{data.counts.verifiedPct}%</p>
            <p className="text-muted-foreground mt-1 text-xs tracking-wide uppercase">
              {t("validation.status.VERIFIED")}
            </p>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.label} className="border-border rounded-lg border p-3">
                <p className="text-xl font-semibold tabular-nums">{tile.value}</p>
                <p className="text-muted-foreground mt-0.5 text-xs">{tile.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Queue */}
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-sm font-semibold">{t("validation.queueTitle")}</h2>
          <p className="text-muted-foreground mt-1 text-xs">{t("validation.queueIntro")}</p>
        </div>

        {data.queue.length === 0 ? (
          <p className="border-border text-muted-foreground rounded-xl border border-dashed p-8 text-center text-sm">
            {t("validation.allClear")}
          </p>
        ) : (
          <div className="bg-card border-border overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-muted-foreground border-border border-b text-start text-[11px] tracking-wider uppercase">
                  <th className="p-3 font-medium">{t("validation.person")}</th>
                  <th className="p-3 font-medium">{t("validation.status.UNVERIFIED")}</th>
                  <th className="p-3 font-medium">{t("validation.completeness")}</th>
                  <th className="p-3 font-medium">{t("validation.missing")}</th>
                  <th className="p-3" />
                </tr>
              </thead>
              <tbody>
                {data.queue.map((r) => (
                  <tr key={r.id} className="border-border/60 border-b last:border-0 align-middle">
                    <td className="p-3 font-medium">
                      <Link href={`/people/${r.id}`} className="hover:underline">
                        {r.fullName}
                      </Link>
                    </td>
                    <td className="p-3">
                      <ValidationBadge status={r.status} labels={labels} />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="bg-muted h-1.5 w-16 overflow-hidden rounded-full">
                          <div className="bg-coral h-full" style={{ width: `${r.completeness}%` }} />
                        </div>
                        <span className="text-muted-foreground text-xs tabular-nums">{r.completeness}%</span>
                      </div>
                    </td>
                    <td className="p-3">
                      {r.missing.length ? (
                        <div className="flex flex-wrap gap-1">
                          {r.missing.map((m) => (
                            <span
                              key={m}
                              className="border-border text-muted-foreground rounded border px-1.5 py-0.5 text-[11px]"
                            >
                              {t(`validation.dim.${m}`)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-xs">{t("validation.nothingMissing")}</span>
                      )}
                    </td>
                    <td className="p-3 text-end">
                      <div className="flex items-center justify-end gap-2">
                        {canValidate && (
                          <form action={validateProfile.bind(null, r.id)}>
                            <Button type="submit" variant="outline" size="sm">
                              {t("validation.verify")}
                            </Button>
                          </form>
                        )}
                        <Link
                          href={`/people/${r.id}`}
                          className={buttonVariants({ variant: "ghost", size: "sm" })}
                        >
                          {t("validation.open")}
                        </Link>
                      </div>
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
