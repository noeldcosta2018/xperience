import Link from "next/link";

// App footer. Themed via tokens (see .xp-footer). Full-width bar, contained
// content aligned to the app grid.
const cols: { heading: string; links: { label: string; href: string }[] }[] = [
  {
    heading: "Directory",
    links: [
      { label: "Search", href: "/directory" },
      { label: "People", href: "/people" },
      { label: "Organizations", href: "/organizations" },
    ],
  },
  {
    heading: "Programmes",
    links: [
      { label: "Positions", href: "/positions" },
      { label: "Inspiration", href: "/inspiration" },
      { label: "Import", href: "/import" },
    ],
  },
  {
    heading: "Support & legal",
    links: [
      { label: "Help centre", href: "/help" },
      { label: "Support", href: "/support" },
      { label: "Terms", href: "/terms" },
      { label: "Privacy", href: "/privacy" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="xp-footer mt-16">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-10 sm:flex-row sm:justify-between">
        <div className="max-w-xs">
          <p className="xp-serif text-foreground text-lg font-medium">
            <span className="text-coral-ink">X</span>perience
          </p>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            Qatar Foundation&apos;s relationship intelligence directory. One shared
            memory of the people and organizations QF knows.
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
          <span>© {2026} Qatar Foundation. Institutional use only.</span>
          <span>Shared data. Segmented access.</span>
        </div>
      </div>
    </footer>
  );
}
