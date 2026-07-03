import Link from "next/link";
import Image from "next/image";
import { signOutAction } from "@/lib/auth/actions";
import { canAccessAdmin } from "@/lib/access/can";
import { ThemeControls } from "@/components/app/ThemeControls";
import wordmark from "../../public/xperience-logo.png";
import wordmarkInk from "../../public/xperience-logo-ink.png";

// Xperience top navigation: centred wordmark on a themed institutional bar
// (styled per theme via .xp-header). The bright logo is swapped for a dark-ink
// lockup under Signal Light's white header. Presentation only.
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

  return (
    <header className="xp-header bg-nav text-nav-foreground sticky top-0 z-40 border-b border-white/10">
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 py-4">
        {/* Left: primary navigation */}
        <nav className="no-scrollbar flex items-center gap-6 overflow-x-auto text-[13px]">
          <Link href="/directory" className={linkClass}>
            Directory
          </Link>
          <Link href="/people" className={linkClass}>
            People
          </Link>
          <Link href="/organizations" className={linkClass}>
            Organizations
          </Link>
          <Link href="/positions" className={linkClass}>
            Positions
          </Link>
          <Link href="/inspiration" className={linkClass}>
            Inspiration
          </Link>
          {canAccessAdmin(roleName) && (
            <>
              <Link href="/import" className={linkClass}>
                Import
              </Link>
              <Link href="/admin/tags" className={linkClass}>
                Admin
              </Link>
            </>
          )}
        </nav>

        {/* Centre: wordmark */}
        <Link
          href="/"
          aria-label="Xperience home"
          className="justify-self-center leading-none"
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

        {/* Right: identity + session */}
        <div className="flex items-center justify-end gap-3 text-xs">
          <span className="text-turquoise-ink hidden tracking-[0.12em] uppercase sm:inline">
            {entityName}
          </span>
          <span className="text-nav-foreground/45 hidden md:inline">{email}</span>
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
      </div>
    </header>
  );
}
