import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { getSessionContext } from "@/lib/auth/session";
import { getComparison } from "@/lib/decision/compare";
import { ContactActions } from "@/components/directory/ContactActions";
import { ValidationBadge } from "@/components/validation/ValidationBadge";

export const metadata = { title: "Compare candidates · Xperience" };

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const { ids: idsRaw } = await searchParams;
  const { t } = await getI18n();
  const ctx = await getSessionContext();
  const viewer = ctx ? { roleName: ctx.roleName, qfEntityId: ctx.qfEntityId } : undefined;
  const ids = (idsRaw ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const cols = await getComparison(ids, viewer);

  const valLabels = {
    VERIFIED: t("validation.status.VERIFIED"),
    NEEDS_UPDATE: t("validation.status.NEEDS_UPDATE"),
    UNVERIFIED: t("validation.status.UNVERIFIED"),
  } as const;

  const bestReadiness = cols.length ? Math.max(...cols.map((c) => c.readiness)) : 0;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="xp-serif text-3xl font-medium tracking-tight">{t("compare.title")}</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl text-sm">{t("compare.intro")}</p>
      </header>

      {cols.length < 2 ? (
        <p className="border-border text-muted-foreground rounded-xl border border-dashed p-10 text-center text-sm">
          {t("compare.pickHint")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="bg-background sticky start-0 z-10 w-40 p-3 text-start align-bottom">
                  <span className="text-muted-foreground text-[11px] tracking-wider uppercase">
                    {t("compare.readiness")}
                  </span>
                </th>
                {cols.map((c) => {
                  const best = c.readiness === bestReadiness && bestReadiness > 0;
                  return (
                    <th
                      key={c.id}
                      className={`border-border min-w-48 border-b p-3 text-start align-bottom ${best ? "bg-coral/[0.06]" : ""}`}
                    >
                      <Link href={`/people/${c.id}`} className="font-medium hover:underline">
                        {c.honorific ? `${c.honorific} ` : ""}
                        {c.fullName}
                      </Link>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="text-coral-ink text-xl font-semibold tabular-nums">
                          {c.readiness}
                        </span>
                        {best && (
                          <span className="bg-coral/12 text-coral-ink rounded-full px-2 py-0.5 text-[10px] font-medium">
                            {t("compare.best")}
                          </span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              <Row label={t("compare.roleOrg")} cols={cols} render={(c) => c.role || c.org ? `${c.role ?? ""}${c.role && c.org ? " · " : ""}${c.org ?? ""}` : "—"} />
              <Row label={t("compare.region")} cols={cols} render={(c) => c.region || c.country || "—"} />
              <Row
                label={t("compare.validation")}
                cols={cols}
                render={(c) => <ValidationBadge status={c.validationStatus} labels={valLabels} />}
              />
              <Row label={t("compare.completeness")} cols={cols} render={(c) => `${c.completeness}%`} />
              <Row label={t("compare.engagements")} cols={cols} render={(c) => c.engagementCount} />
              <Row label={t("compare.publications")} cols={cols} render={(c) => c.publicationCount} />
              <Row
                label={t("compare.openToEngage")}
                cols={cols}
                render={(c) => (c.openToEngage ? t("compare.yes") : t("compare.no"))}
              />
              <Row
                label={t("compare.expertise")}
                cols={cols}
                render={(c) =>
                  c.expertise.length ? (
                    <div className="flex flex-wrap gap-1">
                      {c.expertise.map((e) => (
                        <span key={e} className="border-border rounded-full border px-2 py-0.5 text-xs">
                          {e}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "—"
                  )
                }
              />
              <Row
                label={t("compare.contact")}
                cols={cols}
                render={(c) => (
                  <ContactActions email={c.email} phone={c.phone} linkedinUrl={c.linkedinUrl} />
                )}
              />
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Row({
  label,
  cols,
  render,
}: {
  label: string;
  cols: Awaited<ReturnType<typeof getComparison>>;
  render: (c: Awaited<ReturnType<typeof getComparison>>[number]) => React.ReactNode;
}) {
  return (
    <tr>
      <td className="bg-background text-muted-foreground border-border/60 sticky start-0 z-10 border-b p-3 align-top text-xs font-medium">
        {label}
      </td>
      {cols.map((c) => (
        <td key={c.id} className="border-border/60 border-b p-3 align-top tabular-nums">
          {render(c)}
        </td>
      ))}
    </tr>
  );
}
