import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import {
  canAccessAdmin,
  canManageEntities,
  canViewGrants,
} from "@/lib/access/can";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getSessionContext();
  if (!ctx || !canAccessAdmin(ctx.roleName)) redirect("/");

  const links: { href: string; label: string; show: boolean }[] = [
    { href: "/admin/entities", label: "Entities", show: canManageEntities(ctx.roleName) },
    { href: "/admin/users", label: "Users", show: true },
    { href: "/admin/roles", label: "Roles", show: true },
    { href: "/admin/tags", label: "Tag categories", show: true },
    { href: "/admin/expertise", label: "Expertise", show: true },
    { href: "/admin/statuses", label: "Succession statuses", show: true },
    { href: "/admin/grants", label: "Access grants", show: canViewGrants(ctx.roleName) },
    { href: "/admin/audit", label: "Audit log", show: true },
    { href: "/admin/settings", label: "Settings", show: true },
  ];

  return (
    <div className="grid gap-8 sm:grid-cols-[200px_1fr]">
      <nav className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase">
          Admin
        </span>
        {links
          .filter((l) => l.show)
          .map((l) => (
            <Link key={l.href} href={l.href} className="hover:bg-muted rounded-md px-2 py-1.5 font-medium">
              {l.label}
            </Link>
          ))}
      </nav>
      <div>{children}</div>
    </div>
  );
}
