import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { canAccessAdmin } from "@/lib/access/can";

const PLACEHOLDERS = ["Entities", "Users", "Roles", "Audit log"];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getSessionContext();
  if (!ctx || !canAccessAdmin(ctx.roleName)) redirect("/");

  return (
    <div className="grid gap-8 sm:grid-cols-[200px_1fr]">
      <nav className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase">
          Admin
        </span>
        <Link
          href="/admin/tags"
          className="hover:bg-muted rounded-md px-2 py-1.5 font-medium"
        >
          Tag categories
        </Link>
        <Link
          href="/admin/settings"
          className="hover:bg-muted rounded-md px-2 py-1.5 font-medium"
        >
          Settings
        </Link>
        {PLACEHOLDERS.map((p) => (
          <span key={p} className="text-muted-foreground/50 px-2 py-1.5">
            {p} (Phase 8)
          </span>
        ))}
      </nav>
      <div>{children}</div>
    </div>
  );
}
