# Theme plan — Xperience three-theme design system

One design system, three selectable visual themes: **Obsidian** (default dark),
**Dawn** (light), **Midnight** (deep cobalt dark). No page duplication. UI only:
routes, layouts, search logic, filters, data, APIs, roles, permissions,
validation and workflows are untouched.

## 1. Current theme / styling approach

- **Tailwind v4** with `@theme inline` mapping `--color-*` utilities to CSS
  variables in `app/globals.css`.
- **Two states only:** light values in `:root`, dark values in `.dark`, with a
  `dark` class on `<html>` (default dark). `@custom-variant dark (&:is(.dark *))`
  drives `dark:` utilities.
- A no-FOUC inline script in `app/layout.tsx` reads `localStorage['xp-theme']`
  (`'light'` / else) and adds/removes `.dark` before paint.
- `ThemeToggle` reads the `.dark` class via `useSyncExternalStore` and flips it.
- Brand/hero tokens (`--ink`, `--coral`, `--turquoise`, `--nav`) are fixed; the
  Relationship Field hero is always the dark environment.
- Only the shadcn primitives (`button`, `input`, `textarea`, `select`, `badge`)
  use `dark:` utilities. Everything else already uses semantic utilities
  (`bg-card`, `text-muted-foreground`, `border-border`, `bg-coral`, …).

## 2. Target approach

- Drive themes with a **`data-theme` attribute** on `<html>`
  (`obsidian` | `dawn` | `midnight`) plus semantic CSS variables.
- **Keep the `.dark` class in sync** for the two dark themes (Obsidian,
  Midnight) so the existing shadcn `dark:` utilities stay correct. Dawn runs
  without `.dark`. This is why we don't rely on `dark:` alone.
- Token **values** move out of `.dark {}` into `:root` (Obsidian default) +
  `[data-theme="dawn"]` + `[data-theme="midnight"]` overrides.
- Existing utility names keep working via **aliases** (`--card: var(--surface)`,
  `--muted-foreground: var(--foreground-muted)`, `--coral: var(--accent-coral)`,
  …) defined once; only the semantic tokens change per theme, so aliases
  re-resolve automatically. No mass find-and-replace across screens.

### Masthead stays dark in every theme

The header logo is a bright-on-transparent PNG; a light nav would hide it. The
masthead is therefore a deliberately dark institutional bar in all three themes,
**tinted** per theme (`--nav`): near-black (Obsidian), deep slate (Dawn),
cobalt-black (Midnight). Dark masthead over a light Dawn page reads as an
intentional editorial masthead.

## 3. Token structure

Semantic tokens (source of truth, per theme):

| Token | Role |
|---|---|
| `--background` | page background |
| `--surface` | card / panel |
| `--surface-raised` | popover / elevated |
| `--surface-muted` | muted fills, segmented control track |
| `--foreground` | primary text |
| `--foreground-muted` | secondary text (≥4.5:1 body) |
| `--border` | hairline borders |
| `--border-strong` | inputs, stronger dividers |
| `--accent-teal` | teal knowledge signal |
| `--accent-coral` | primary action base |
| `--accent-coral-hover` | primary action hover |
| `--focus-ring` | keyboard focus ring |
| `--hero-overlay` | hero scrim base |
| `--signal-line` | low-opacity relationship-field lines |

Fixed-but-tinted per theme: `--nav`, `--nav-foreground`, `--ink`,
`--ink-elevated` (masthead + always-dark hero, cobalt-tinted in Midnight).
Adaptive accent **text** (kept for contrast): `--coral-ink`, `--turquoise-ink`
(deep on Dawn, bright on dark themes).

New Tailwind utilities are exposed by adding `--color-surface`,
`--color-surface-raised`, `--color-surface-muted`, `--color-foreground-muted`,
`--color-border-strong`, `--color-accent-teal`, `--color-accent-coral`,
`--color-accent-coral-hover`, `--color-focus-ring`, `--color-signal-line` to
`@theme inline`. Aliases keep the legacy names (`bg-card`, `text-muted-foreground`,
`bg-coral`, `text-coral-ink`, …) valid.

The hero uses explicit fixed-on-dark values (`text-[#f2f0ec]`, `border-white/15`,
SVG hexes) because it is theme-independent by design; these are intentionally not
tokenised. Its base tint reads from `--ink` so Midnight can go cobalt.

## 4. Theme persistence & first-visit

- Selection stored in `localStorage['xp-theme']` as `obsidian|dawn|midnight`.
- The last **dark** theme is stored in `localStorage['xp-theme-dark']` so the
  sun/moon shortcut can return to it from Dawn.
- **First visit:** no stored value → OS preference picks the default
  (`prefers-color-scheme: light` → Dawn, else Obsidian). **Midnight is only ever
  a deliberate user choice**, never auto-selected.
- **No flash:** an inline script in `<body>` (before content) sets `data-theme`
  and the `.dark` class before first paint. `:root` defaults to Obsidian, and
  the SSR `<html>` keeps `class="dark"`, so the pre-script state already matches
  the default; Dawn/Midnight are applied before paint. Legacy `'light'`/`'dark'`
  values migrate to `dawn`/`obsidian`.
- Runtime changes use `useSyncExternalStore` over a MutationObserver on
  `data-theme`, so the selector and shortcut always reflect the live theme.

## 5. How the three references map in

| Reference | background | surface | text | teal signal | coral action | masthead |
|---|---|---|---|---|---|---|
| **Obsidian** | near-black `#131315` | slate `#1c1c20` | `#f2f0ec` | `#4fe3c1` | `#ff5a36` | near-black |
| **Dawn** | warm ivory `#f7f5f2` | white / mist `#fff` | deep navy `#142033` | `#0c7d69` text / `#14c3a6` fill | `#ff5a36` | deep slate |
| **Midnight** | blue-black `#0a1020` | dark blue `#121a2e` | pale `#eaf0fb` | teal `#5ce0cf` / pale-blue | `#ff5a36` | cobalt-black |

Midnight is the cinematic variant: same structure as Obsidian, cobalt-tinted
surfaces and hero, teal + pale-blue signal detail.

## 6. Components affected (first pass)

1. **App header** (`TopNav`) — nav tint via `--nav`; theme controls added.
2. **Theme controls** (new `ThemeControls`) — sun/moon shortcut + an Appearance
   popover with three preview cards, placed in the header identity cluster (the
   app has no account dropdown; this is the appearance menu). No settings page.
3. **Directory search screen / hero / filters / chips** (`SearchControls`) —
   already semantic; verified across all three themes.
4. **Buttons** — new `XperienceButton` (`primary` coral→warm-orange, `secondary`
   bordered surface, `ghost` text+arrow, `signal` spectral border animated only
   on hover/focus/active). Wired into the hero Search (primary capsule) and
   Apply filters (secondary). Standards: ≥44px target, visible focus, disabled,
   loading, arrow shifts only on hover, `prefers-reduced-motion` respected.
5. **Empty state** — semantic tokens, verified in all themes.

## 7. Verification

- `npm run typecheck`, `npx eslint`.
- Manually switch all three themes in the browser; confirm header, hero,
  filters, chips, buttons and empty state; confirm body/secondary text contrast
  ≥4.5:1; confirm the choice survives refresh (persistence + no FOUC); confirm
  reduced-motion disables the signal animation.
