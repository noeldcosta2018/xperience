"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Moon, Palette, Sun } from "lucide-react";
import {
  THEMES,
  type ThemeId,
  applyTheme,
  currentTheme,
  isDarkTheme,
  lastDarkTheme,
  subscribeTheme,
} from "./theme";

// Header theme controls: a sun/moon shortcut (Dawn <-> last dark theme) and an
// Appearance popover with three preview cards. All three themes share one design
// system; this only swaps the active [data-theme]. See docs/theme-plan.md.
export function ThemeControls() {
  const active = useSyncExternalStore(subscribeTheme, currentTheme, () => "obsidian" as ThemeId);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeIsDark = isDarkTheme(active);
  const iconBtn =
    "text-nav-foreground/70 hover:text-nav-foreground inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 transition-colors hover:border-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40";

  return (
    <div ref={wrapRef} className="relative flex items-center gap-1.5">
      {/* Quick shortcut: toggle between Dawn and the last dark theme */}
      <button
        type="button"
        onClick={() => applyTheme(activeIsDark ? "dawn" : lastDarkTheme())}
        aria-label={activeIsDark ? "Switch to light theme" : "Switch to dark theme"}
        title={activeIsDark ? "Switch to light" : "Switch to dark"}
        className={iconBtn}
      >
        {activeIsDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      </button>

      {/* Appearance menu */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Appearance"
        aria-haspopup="menu"
        aria-expanded={open}
        title="Appearance"
        className={iconBtn}
      >
        <Palette className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Appearance"
          className="bg-surface-raised border-border absolute top-full right-0 z-50 mt-2 w-64 rounded-xl border p-3 shadow-xl"
        >
          <p className="text-foreground-muted mb-2.5 px-1 text-[11px] font-semibold tracking-wider uppercase">
            Appearance
          </p>
          <div className="flex flex-col gap-1.5">
            {THEMES.map((t) => {
              const selected = t.id === active;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    applyTheme(t.id);
                    setOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-lg border p-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                    selected
                      ? "border-accent-coral/70 bg-surface-muted"
                      : "border-border hover:bg-surface-muted"
                  }`}
                >
                  <ThemeSwatch preview={t.preview} />
                  <span className="min-w-0 flex-1">
                    <span className="text-foreground block text-sm font-medium">{t.label}</span>
                    <span className="text-foreground-muted block truncate text-xs">{t.blurb}</span>
                  </span>
                  {selected && <Check className="text-accent-coral h-4 w-4 shrink-0" aria-hidden />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// Mini preview: background, a raised surface, a text line, a teal signal dot and
// a coral action chip — the five colours that define each theme.
function ThemeSwatch({ preview }: { preview: (typeof THEMES)[number]["preview"] }) {
  return (
    <span
      className="relative flex h-10 w-12 shrink-0 items-end gap-1 overflow-hidden rounded-md border border-black/10 p-1.5"
      style={{ background: preview.bg }}
      aria-hidden
    >
      <span
        className="absolute top-1.5 left-1.5 h-1.5 w-6 rounded-full"
        style={{ background: preview.text, opacity: 0.85 }}
      />
      <span
        className="absolute top-4 left-1.5 h-4 w-5 rounded-sm"
        style={{ background: preview.surface }}
      />
      <span className="ml-auto flex items-center gap-1">
        <span className="h-2 w-2 rounded-full" style={{ background: preview.teal }} />
        <span className="h-2.5 w-3.5 rounded-[3px]" style={{ background: preview.coral }} />
      </span>
    </span>
  );
}
