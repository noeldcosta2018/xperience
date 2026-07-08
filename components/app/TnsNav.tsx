"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TreeDeciduous, PieChart, Users, FolderClosed, ClipboardList, Sparkles } from "lucide-react";
import { useThemeId } from "./useTheme";

// The QF TNS floating capsule menu (client Figma concept). A centred, icon-only
// pill: the active section expands to show its label, the assistant avatar sits
// at the right end. Only rendered under the "tns" theme; every other theme keeps
// the classic grouped NavMenu.
const ITEMS = [
  { href: "/discover", label: "QF", Icon: TreeDeciduous },
  { href: "/insights", label: "Insights", Icon: PieChart },
  { href: "/people", label: "People", Icon: Users },
  { href: "/projects", label: "Projects", Icon: FolderClosed },
  { href: "/tasks", label: "Tasks", Icon: ClipboardList },
];

export function TnsNav() {
  const theme = useThemeId();
  const pathname = usePathname();
  if (theme !== "tns") return null;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 justify-center lg:flex">
      <nav
        aria-label="Primary"
        className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/70 bg-white/70 p-1.5 shadow-[0_12px_34px_-14px_rgba(16,48,40,0.35),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-xl"
      >
        {ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "flex h-9 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-semibold text-[#0a3c34] shadow-[0_2px_8px_-2px_rgba(16,48,40,0.25)]"
                  : "grid size-9 place-items-center rounded-full text-[#8a8a8e] transition-colors hover:bg-white/80 hover:text-[#0a3c34]"
              }
            >
              <Icon className="size-[18px]" strokeWidth={2} aria-hidden />
              {active && <span>{label}</span>}
            </Link>
          );
        })}
        <Link
          href="/assistant"
          aria-label="Assistant"
          className="ms-0.5 grid size-9 place-items-center rounded-full bg-gradient-to-br from-[#4fe3c1] to-[#0a3c34] text-white shadow-[0_4px_12px_-3px_rgba(10,60,52,0.5)] transition-transform hover:scale-105"
        >
          <Sparkles className="size-[17px]" strokeWidth={2} aria-hidden />
        </Link>
      </nav>
    </div>
  );
}
