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

  const links: { href: string; label: string; show: boolean }[] = [
    { href: "/admin/governance", label: t("admin.nav.governance"), show: true },
    { href: "/admin/validation", label: t("nav.validation"), show: true },
    { href: "/admin/data-health", label: t("nav.dataHealth"), show: true },
    { href: "/admin/reports", label: t("nav.reports"), show: true },
    { href: "/admin/integrations", label: t("nav.integrations"), show: true },
    { href: "/admin/entities", label: t("admin.nav.entities"), show: canManageEntities(ctx.roleName) },
    { href: "/admin/users", label: t("admin.nav.users"), show: true },
    { href: "/admin/roles", label: t("admin.nav.roles"), show: true },
    { href: "/admin/tags", label: t("admin.nav.tagCategories"), show: true },
    { href: "/admin/expertise", label: t("admin.nav.expertise"), show: true },
    { href: "/admin/statuses", label: t("admin.nav.statuses"), show: true },
    { href: "/admin/grants", label: t("admin.nav.grants"), show: canViewGrants(ctx.roleName) },
    { href: "/admin/audit", label: t("admin.nav.audit"), show: true },
    { href: "/admin/settings", label: t("admin.nav.settings"), show: true },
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
