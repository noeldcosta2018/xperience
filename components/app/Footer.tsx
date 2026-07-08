import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

// App footer. Themed via tokens (see .xp-footer). Full-width bar, contained
// content aligned to the app grid.
export async function Footer() {
  const { t } = await getI18n();
  const cols: { heading: string; links: { label: string; href: string }[] }[] = [
    {
      heading: t("footer.directory"),
      links: [
        { label: t("footer.search"), href: "/directory" },
        { label: t("footer.people"), href: "/people" },
        { label: t("footer.organizations"), href: "/organizations" },
      ],
    },
    {
      heading: t("footer.programmes"),
      links: [
        { label: t("footer.positions"), href: "/positions" },
        { label: t("footer.inspiration"), href: "/inspiration" },
        { label: t("footer.import"), href: "/import" },
      ],
    },
    {
      heading: t("footer.supportLegal"),
      links: [
        { label: t("footer.help"), href: "/help" },
        { label: t("footer.support"), href: "/support" },
        { label: t("footer.terms"), href: "/terms" },
        { label: t("footer.privacy"), href: "/privacy" },
      ],
    },
  ];

  return (
    <footer className="xp-footer mt-16">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10 sm:flex-row sm:justify-between">
        {/* Brand — Xperience on the classic/DXC themes; the QF programme name on
            the TNS theme (client design carries no Xperience branding). Toggled
            by CSS on [data-surface="tns"] (see .xp-foot-brand rules). */}
        <div className="xp-foot-brand max-w-xs">
          <p className="xp-serif text-foreground text-lg font-medium">
            <span className="text-coral-ink">X</span>perience
          </p>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{t("footer.tagline")}</p>
        </div>
        <div className="xp-foot-brand-tns max-w-xs">
          <p className="text-foreground text-lg leading-snug font-semibold">
            Qatar Foundation Talent Networking Program
          </p>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            Qatar Foundation&apos;s talent networking program connecting experts, organizations,
            projects, and institutional knowledge across the QF network.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-12 gap-y-8">
          {cols.map((col) => (
            <div key={col.heading}>
              <p className="text-foreground-muted mb-3 text-xs font-semibold tracking-wider uppercase">
                {col.heading}
              </p>
              <ul className="flex flex-col gap-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-border/60 border-t">
        <div className="text-muted-foreground mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-4 text-xs">
          <span>{t("footer.rights")}</span>
          <span>{t("footer.model")}</span>
        </div>
      </div>
    </footer>
  );
}
