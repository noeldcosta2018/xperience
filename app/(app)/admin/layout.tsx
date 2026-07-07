import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import {
  canAccessAdmin,
  canManageEntities,
  canViewGrants,
} from "@/lib/access/can";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getSessionContext();
  if (!ctx || !canAccessAdmin(ctx.roleName)) redirect("/");
  const { t } = await getI18n();

  // Qatar Foundation (super admin) manages everything. An entity admin manages
  // only its own entity: its users, governance row, and audit, plus the
  // profile-quality views. Global config (entities, roles, shared taxonomies,
  // integrations, settings, reports, grants, expert requests) is QF only, so
  // those items are hidden from entity admins and their pages redirect.
  const isSuper = ctx.roleName === "SUPER_ADMIN";
  const links: { href: string; label: string; show: boolean }[] = [
    { href: "/admin/governance", label: t("admin.nav.governance"), show: true },
    { href: "/admin/validation", label: t("nav.validation"), show: true },
    { href: "/admin/data-health", label: t("nav.dataHealth"), show: true },
    { href: "/admin/users", label: t("admin.nav.users"), show: true },
    { href: "/admin/audit", label: t("admin.nav.audit"), show: true },
    { href: "/admin/requests", label: t("nav.requests"), show: isSuper },
    { href: "/admin/workflows", label: t("nav.workflows"), show: true },
    { href: "/admin/entities", label: t("admin.nav.entities"), show: canManageEntities(ctx.roleName) },
    { href: "/admin/roles", label: t("admin.nav.roles"), show: isSuper },
    { href: "/admin/tags", label: t("admin.nav.tagCategories"), show: isSuper },
    { href: "/admin/expertise", label: t("admin.nav.expertise"), show: isSuper },
    { href: "/admin/statuses", label: t("admin.nav.statuses"), show: isSuper },
    { href: "/admin/integrations", label: t("nav.integrations"), show: isSuper },
    { href: "/admin/reports", label: t("nav.reports"), show: isSuper },
    { href: "/admin/grants", label: t("admin.nav.grants"), show: canViewGrants(ctx.roleName) },
    { href: "/admin/settings", label: t("admin.nav.settings"), show: isSuper },
  ];

  return (
    <div className="grid gap-8 sm:grid-cols-[200px_1fr]">
      <nav className="flex flex-col gap-1 text-sm">
        <span className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase">
          {t("admin.nav.label")}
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
