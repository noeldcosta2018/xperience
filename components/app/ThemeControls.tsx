"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Palette } from "lucide-react";
import {
  THEMES,
  type ThemeId,
  type ThemePreview,
  applyTheme,
  currentTheme,
  subscribeTheme,
} from "./theme";

// Header Appearance control: a popover listing the four Xperience themes as
// preview cards. Selecting one swaps the active [data-theme]; the choice
// persists. See docs/xperience-theme-redesign.md.
//
// `inline` renders the theme cards directly (no trigger, no popover) for use
// inside the mobile nav drawer, where an absolute popover would be pushed
// off-screen and clipped by the drawer's overflow.
export function ThemeControls({
  inline = false,
  onSelected,
}: {
  inline?: boolean;
  onSelected?: () => void;
}) {
  const active = useSyncExternalStore(subscribeTheme, currentTheme, () => "classic" as ThemeId);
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

  const activeLabel = THEMES.find((t) => t.id === active)?.label ?? "Theme";

  if (inline) {
    return (
      <div>
        <p className="text-nav-foreground/55 mb-2.5 text-[11px] font-semibold tracking-wider uppercase">
          Appearance
        </p>
        <div className="flex flex-col gap-1.5">
          <ThemeCardList
            active={active}
            onSelect={(id) => {
              applyTheme(id);
              onSelected?.();
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapRef} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Appearance: ${activeLabel}`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Appearance"
        className="text-nav-foreground/70 hover:text-nav-foreground inline-flex h-8 items-center gap-1.5 rounded-full border border-[color:color-mix(in_oklab,var(--nav-foreground)_20%,transparent)] px-3 text-xs font-medium transition-colors hover:border-[color:color-mix(in_oklab,var(--nav-foreground)_38%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:color-mix(in_oklab,var(--nav-foreground)_40%,transparent)]"
      >
        <Palette className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Theme</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Appearance"
          className="bg-surface-raised border-border absolute top-full right-0 z-50 mt-2 w-72 rounded-xl border p-3 shadow-2xl"
        >
          <p className="text-foreground-muted mb-2.5 px-1 text-[11px] font-semibold tracking-wider uppercase">
            Appearance
          </p>
          <div className="flex flex-col gap-1.5">
            <ThemeCardList
              active={active}
              onSelect={(id) => {
                applyTheme(id);
                setOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// The four selectable theme cards, shared by the desktop popover and the
// inline (mobile drawer) layout.
function ThemeCardList({
  active,
  onSelect,
}: {
  active: ThemeId;
  onSelect: (id: ThemeId) => void;
}) {
  return (
    <>
      {THEMES.map((t) => {
        const selected = t.id === active;
        return (
          <button
            key={t.id}
            type="button"
            role="menuitemradio"
            aria-checked={selected}
            onClick={() => onSelect(t.id)}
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
    </>
  );
}

// Mini preview of each theme: background, an elevated surface card, a heading
// line, a teal signal dot and the CTA chip — the marks that distinguish them.
function ThemeSwatch({ preview }: { preview: ThemePreview }) {
  return (
    <span
      className="relative flex h-11 w-14 shrink-0 overflow-hidden rounded-md border border-black/15 bg-cover bg-center"
      style={
        preview.image
          ? { backgroundImage: `url(${preview.image})` }
          : { background: preview.bg }
      }
      aria-hidden
    >
      <span
        className="absolute top-1.5 right-1.5 bottom-1.5 left-6 rounded-[3px] border"
        style={{ background: preview.surface, borderColor: preview.surfaceBorder }}
      />
      <span
        className="absolute top-2 left-2 h-1 w-2.5 rounded-full"
        style={{ background: preview.text, opacity: 0.9 }}
      />
      <span
        className="absolute top-4 left-2 h-1.5 w-1.5 rounded-full"
        style={{ background: preview.teal }}
      />
      <span
        className="absolute right-2 bottom-2 h-2 w-4 rounded-full"
        style={{ background: preview.action }}
      />
    </span>
  );
}
