import Link from "next/link";
import { signOutAction } from "@/lib/auth/actions";
import { canAccessAdmin } from "@/lib/access/can";

// Deep-burgundy top navigation (Block 0). Sets identity + access context display;
// it does not scope the shared directory data.
export function TopNav({
  entityName,
  email,
  roleName,
}: {
  entityName: string;
  email: string;
  roleName: string;
}) {
  return (
    <header className="bg-nav text-nav-foreground">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold tracking-wide">
            QF Talent Directory
          </Link>
          <nav className="flex items-center gap-4 text-sm opacity-90">
            <Link href="/directory" className="hover:opacity-100">
              Directory
            </Link>
            <Link href="/people" className="hover:opacity-100">
              People
            </Link>
            <Link href="/organizations" className="hover:opacity-100">
              Organizations
            </Link>
            <Link href="/positions" className="hover:opacity-100">
              Positions
            </Link>
            {canAccessAdmin(roleName) && (
              <>
                <Link href="/import" className="hover:opacity-100">
                  Import
                </Link>
                <Link href="/admin/tags" className="hover:opacity-100">
                  Admin
                </Link>
              </>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-gold">{entityName}</span>
          <span className="opacity-80">{email}</span>
          <span className="rounded-full border border-white/25 px-2 py-0.5">
            {roleName}
          </span>
          <form action={signOutAction}>
            <button type="submit" className="underline-offset-2 hover:underline">
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
