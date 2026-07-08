import Link from "next/link";
import Image from "next/image";
import { TreeDeciduous } from "lucide-react";
import { signOutAction } from "@/lib/auth/actions";
import { canAccessAdmin } from "@/lib/access/can";
import { ThemeControls } from "@/components/app/ThemeControls";
import { MobileNav } from "@/components/app/MobileNav";
import { type NavGroup } from "@/components/app/NavMenu";
import { PrimaryNav } from "@/components/app/PrimaryNav";
import { TnsNav } from "@/components/app/TnsNav";
import { LanguageToggle } from "@/components/i18n/LanguageToggle";
import { getI18n } from "@/lib/i18n/server";
import wordmark from "../../public/xperience-logo.png";
import wordmarkInk from "../../public/xperience-logo-ink.png";

// Xperience top navigation: a themed institutional bar (styled per theme via
// .xp-header). Full nav + identity above lg; a hamburger drawer below it.
export async function TopNav({
  entityName,
  email,
  roleName,
  isMain,
}: {
  entityName: string;
  email: string;
  roleName: string;
  isMain: boolean;
}) {
  const { t } = await getI18n();
  const admin = canAccessAdmin(roleName);
  const isSuper = roleName === "SUPER_ADMIN";

  // Primary navigation grouped into structured block menus (see NavMenu). Groups
  // keep the bar to a few clear categories instead of a long, clipped strip.
  const groups: NavGroup[] = [
    {
      label: t("nav.grp.directory"),
      items: [
        { href: "/directory", label: t("nav.directory") },
        { href: "/people", label: t("nav.people") },
        { href: "/organizations", label: t("nav.organizations") },
      ],
    },
    {
      label: t("nav.grp.intelligence"),
      items: [
        { href: "/intelligence", label: t("nav.intelligence") },
        { href: "/assistant", label: t("nav.assistant") },
        { href: "/insights", label: t("nav.insights") },
        { href: "/themes", label: t("nav.themes") },
      ],
    },
    {
      label: t("nav.grp.talent"),
      items: [
        // The marketplace is Qatar Foundation's tool (the main entity only).
        ...(isMain ? [{ href: "/marketplace", label: t("nav.marketplace") }] : []),
        { href: "/positions", label: t("nav.positions") },
        { href: "/projects", label: t("nav.projects") },
        { href: "/tasks", label: t("nav.tasks") },
        { href: "/workflows", label: t("nav.workflows") },
      ],
    },
    {
      label: t("nav.grp.more"),
      items: [
        { href: "/inspiration", label: t("nav.inspiration") },
        ...(isSuper ? [{ href: "/admin/requests", label: t("nav.requests") }] : []),
        ...(admin
          ? [
              { href: "/import", label: t("nav.import") },
              { href: "/admin/tags", label: t("nav.admin") },
            ]
          : []),
      ],
    },
  ];

  return (
    <header className="xp-header bg-nav text-nav-foreground sticky top-0 z-40 border-b border-white/10">
      <div className="relative mx-auto flex max-w-6xl items-center gap-3 px-5 py-3.5 sm:px-6 lg:gap-7 lg:py-4">
        {/* QF TNS floating capsule menu (only renders under the tns theme) */}
        <TnsNav />
        {/* Mobile: hamburger */}
        <MobileNav groups={groups} entityName={entityName} email={email} roleName={roleName} />

        {/* Brand — left aligned. Xperience wordmark on classic/DXC themes; the QF
            tree mark on the TNS theme (client design has no Xperience branding). */}
        <Link href="/" aria-label="Home" className="shrink-0 leading-none">
          <Image
            src={wordmark}
            alt="Xperience"
            priority
            sizes="120px"
            className="xp-logo h-[18px] w-auto sm:h-5"
          />
          <Image
            src={wordmarkInk}
            alt="Xperience"
            priority
            sizes="120px"
            className="xp-logo-ink h-[18px] w-auto sm:h-5"
          />
          <span className="xp-logo-tns items-center text-[#0a3c34]" aria-label="Qatar Foundation">
            <TreeDeciduous className="h-8 w-8" strokeWidth={1.5} aria-hidden />
          </span>
        </Link>

        {/* Desktop: primary navigation as grouped block menus (classic themes) */}
        <PrimaryNav groups={groups} />
        <div className="flex-1" />

        {/* Desktop: identity + session */}
        <div className="hidden shrink-0 items-center gap-3 text-xs lg:flex">
          <span className="xp-id-detail text-turquoise-ink hidden tracking-[0.12em] uppercase xl:inline">
            {entityName}
          </span>
          <span className="xp-id-detail text-nav-foreground/45 hidden xl:inline">{email}</span>
          <span className="rounded-full border border-[color:color-mix(in_oklab,var(--nav-foreground)_22%,transparent)] px-2.5 py-0.5 text-nav-foreground/80">
            {roleName}
          </span>
          <LanguageToggle />
          <ThemeControls />
          <form action={signOutAction}>
            <button
              type="submit"
              className="text-nav-foreground/60 transition-colors hover:text-nav-foreground"
            >
              {t("nav.signOut")}
            </button>
          </form>
        </div>

        {/* DXC co-brand mark — Xperience wordmark sits on the left; this shows on
            the right, but only when the DXC theme is active (toggled via CSS). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/dxc-logo.svg" alt="DXC" className="xp-dxc-mark ms-auto h-4 w-[57px] shrink-0 sm:h-[18px] sm:w-16" />
      </div>
    </header>
  );
}
