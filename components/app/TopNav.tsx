import Link from "next/link";
import Image from "next/image";
import { signOutAction } from "@/lib/auth/actions";
import { canAccessAdmin } from "@/lib/access/can";
import { ThemeControls } from "@/components/app/ThemeControls";
import { MobileNav } from "@/components/app/MobileNav";
import wordmark from "../../public/xperience-logo.png";
import wordmarkInk from "../../public/xperience-logo-ink.png";

// Xperience top navigation: a themed institutional bar (styled per theme via
// .xp-header). Full nav + identity above lg; a hamburger drawer below it.
export function TopNav({
  entityName,
  email,
  roleName,
}: {
  entityName: string;
  email: string;
  roleName: string;
}) {
  const linkClass =
    "whitespace-nowrap text-nav-foreground/60 transition-colors duration-200 hover:text-nav-foreground";

  const links = [
    { href: "/directory", label: "Directory" },
    { href: "/intelligence", label: "Intelligence" },
    { href: "/people", label: "People" },
    { href: "/organizations", label: "Organizations" },
    { href: "/positions", label: "Positions" },
    { href: "/inspiration", label: "Inspiration" },
    ...(canAccessAdmin(roleName)
      ? [
          { href: "/import", label: "Import" },
          { href: "/admin/tags", label: "Admin" },
        ]
      : []),
  ];

  return (
    <header className="xp-header bg-nav text-nav-foreground sticky top-0 z-40 border-b border-white/10">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3.5 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:py-4">
        {/* Mobile: hamburger */}
        <MobileNav links={links} entityName={entityName} email={email} roleName={roleName} />

        {/* Desktop: primary navigation */}
        <nav className="no-scrollbar hidden items-center gap-6 overflow-x-auto text-[13px] lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass}>
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Centre: wordmark */}
        <Link
          href="/"
          aria-label="Xperience home"
          className="mx-auto leading-none lg:mx-0 lg:justify-self-center"
        >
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
        </Link>

        {/* Desktop: identity + session */}
        <div className="hidden items-center justify-end gap-3 text-xs lg:flex">
          <span className="text-turquoise-ink hidden tracking-[0.12em] uppercase xl:inline">
            {entityName}
          </span>
          <span className="text-nav-foreground/45 hidden xl:inline">{email}</span>
          <span className="rounded-full border border-[color:color-mix(in_oklab,var(--nav-foreground)_22%,transparent)] px-2.5 py-0.5 text-nav-foreground/80">
            {roleName}
          </span>
          <ThemeControls />
          <form action={signOutAction}>
            <button
              type="submit"
              className="text-nav-foreground/60 transition-colors hover:text-nav-foreground"
            >
              Sign out
            </button>
          </form>
        </div>

        {/* Mobile: right spacer to keep the wordmark centred */}
        <span className="w-9 lg:hidden" aria-hidden />
      </div>
    </header>
  );
}
