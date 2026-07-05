"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { signOutAction } from "@/lib/auth/actions";
import { ThemeControls } from "./ThemeControls";
import { type NavGroup } from "./NavMenu";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { useT } from "@/components/i18n/I18nProvider";

const dividerTop =
  "border-t border-[color:color-mix(in_oklab,var(--nav-foreground)_12%,transparent)]";

// Mobile navigation: a hamburger that opens a slide-in drawer with the grouped
// nav, identity and controls. Shown below lg; the block menu is used above.
export function MobileNav({
  groups,
  entityName,
  email,
  roleName,
}: {
  groups: NavGroup[];
  entityName: string;
  email: string;
  roleName: string;
}) {
  const [open, setOpen] = useState(false);
  const t = useT();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="text-nav-foreground/80 hover:text-nav-foreground -ml-1.5 inline-flex h-10 w-10 touch-manipulation items-center justify-center rounded-lg"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open &&
        createPortal(
          // Portal to <body>: a theme with a backdrop-filter on the sticky
          // header (glass surfaces) turns the header into a containing block for
          // fixed descendants, which would trap this drawer inside the header
          // strip. Rendering at the body escapes that so `fixed inset-0` covers
          // the real viewport.
          <div className="fixed inset-0 z-50">
            <button
              aria-label="Close menu"
              onClick={() => setOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
            />
          <div className="bg-nav text-nav-foreground absolute inset-y-0 start-0 flex w-80 max-w-[86%] flex-col gap-5 overflow-y-auto overscroll-contain p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-turquoise-ink text-xs font-semibold tracking-[0.14em] uppercase">
                {t("nav.menu")}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="text-nav-foreground/70 hover:text-nav-foreground inline-flex h-9 w-9 items-center justify-center rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-5">
              {groups.map((g) => (
                <div key={g.label}>
                  <p className="text-nav-foreground/45 mb-1.5 text-[11px] font-semibold tracking-wider uppercase">
                    {g.label}
                  </p>
                  <div className="flex flex-col">
                    {g.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className="text-nav-foreground/85 hover:text-nav-foreground py-2 text-[15px] font-medium"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className={`mt-auto flex flex-col gap-4 pt-4 ${dividerTop}`}>
              <LanguageToggle className="w-fit" />
              <ThemeControls inline onSelected={() => setOpen(false)} />
            </div>

            <div className={`text-nav-foreground/55 flex flex-col gap-1 pt-4 text-xs ${dividerTop}`}>
              <span className="text-turquoise-ink tracking-[0.12em] uppercase">{entityName}</span>
              <span className="break-all">{email}</span>
              <span>{roleName}</span>
            </div>

            <form action={signOutAction}>
              <button
                type="submit"
                className="text-nav-foreground/80 hover:text-nav-foreground w-full rounded-full border border-[color:color-mix(in_oklab,var(--nav-foreground)_22%,transparent)] px-3.5 py-2.5 text-sm font-medium"
              >
                {t("nav.signOut")}
              </button>
            </form>
          </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
