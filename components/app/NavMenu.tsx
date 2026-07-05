"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  ChevronDown,
  LayoutGrid,
  Users,
  Building2,
  Sparkles,
  Bot,
  BarChart3,
  Shapes,
  Store,
  Target,
  FolderKanban,
  ListChecks,
  Lightbulb,
  Upload,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string };
export type NavGroup = { label: string; items: NavItem[] };

// Icon per destination (kept here, in the client component, since icon
// components are not serializable across the server -> client boundary).
const ICONS: Record<string, LucideIcon> = {
  "/directory": LayoutGrid,
  "/people": Users,
  "/organizations": Building2,
  "/intelligence": Sparkles,
  "/assistant": Bot,
  "/insights": BarChart3,
  "/themes": Shapes,
  "/marketplace": Store,
  "/positions": Target,
  "/projects": FolderKanban,
  "/tasks": ListChecks,
  "/inspiration": Lightbulb,
  "/import": Upload,
  "/admin/tags": Settings,
};

const PANEL_W = 264;

// Desktop primary navigation as a set of grouped block menus. Each trigger opens
// a structured panel of its destinations. The panel is portaled to <body> so it
// escapes the sticky header's stacking context (a backdrop-filter on the header
// would otherwise trap and clip it). Shown above lg; MobileNav covers below.
export function NavMenu({ groups }: { groups: NavGroup[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState<number | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const navRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const itemActive = useCallback(
    (href: string) => pathname === href || pathname.startsWith(href + "/"),
    [pathname],
  );
  const groupActive = (g: NavGroup) => g.items.some((i) => itemActive(i.href));

  const cancelClose = () => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(null), 130);
  };

  const openAt = useCallback((idx: number) => {
    cancelClose();
    const el = triggers.current[idx];
    if (!el) return;
    const r = el.getBoundingClientRect();
    const left = Math.max(16, Math.min(r.left, window.innerWidth - PANEL_W - 16));
    setPos({ left, top: Math.round(r.bottom + 8) });
    setOpen(idx);
  }, []);

  // Close on route change: compare against the previous pathname during render
  // (the React-sanctioned "store info from previous renders" pattern).
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    if (open !== null) setOpen(null);
  }

  // While open: close on outside click, Escape, or resize (stale position).
  useEffect(() => {
    if (open === null) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || navRef.current?.contains(target)) return;
      setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    const onResize = () => setOpen(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const activeGroup = open !== null ? groups[open] : null;

  return (
    <nav ref={navRef} className="hidden min-w-0 items-center gap-0.5 lg:flex" aria-label="Primary">
      {groups.map((g, idx) => (
        <button
          key={g.label}
          ref={(el) => {
            triggers.current[idx] = el;
          }}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open === idx}
          onMouseEnter={() => openAt(idx)}
          onMouseLeave={scheduleClose}
          onClick={() => (open === idx ? setOpen(null) : openAt(idx))}
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors ${
            groupActive(g) || open === idx
              ? "text-nav-foreground"
              : "text-nav-foreground/60 hover:text-nav-foreground"
          }`}
        >
          {g.label}
          <ChevronDown
            className={`h-3.5 w-3.5 transition-transform duration-200 ${open === idx ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
      ))}

      {activeGroup &&
        pos &&
        createPortal(
          <div
            ref={panelRef}
            role="menu"
            aria-label={activeGroup.label}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            style={{ position: "fixed", left: pos.left, top: pos.top, width: PANEL_W }}
            className="bg-surface-raised border-border animate-in fade-in slide-in-from-top-1 z-[200] rounded-2xl border p-2 shadow-2xl duration-150"
          >
            <p className="text-foreground-muted px-3 pt-1.5 pb-1 text-[11px] font-semibold tracking-wider uppercase">
              {activeGroup.label}
            </p>
            <div className="flex flex-col">
              {activeGroup.items.map((item) => {
                const Icon = ICONS[item.href] ?? LayoutGrid;
                const active = itemActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    onClick={() => setOpen(null)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      active
                        ? "bg-surface-muted text-coral-ink font-medium"
                        : "text-foreground hover:bg-surface-muted"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? "text-coral-ink" : "text-foreground-muted"}`}
                      aria-hidden
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>,
          document.body,
        )}
    </nav>
  );
}
