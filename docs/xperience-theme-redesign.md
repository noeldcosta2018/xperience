# Xperience theme redesign — four presentation systems

Four selectable themes for the **same** application. Not colour swaps: each theme
redesigns the presentation layer so the Directory screen feels materially
different. Functionality is untouched — routes, APIs, data models, permissions,
search, filters, form fields, workflows, business logic and content are all
preserved. Only the visual layer changes.

Grounded in the three Stitch references in
`design-reference/themes/stitch/…` (`_1` → Signal Dark, `_2` → Signal Light,
`_3` → Cobalt Intelligence). Reference DNA shared by all three Stitch screens:
full-bleed institutional hero with teal + coral **network lines**, a giant
**condensed uppercase display heading**, and a card grid with **outline icons +
arrow CTAs**. Each theme expresses that DNA through a different surface language.

---

## How four themes coexist without touching functionality

- `data-theme` on `<html>` takes four values: `classic`, `signal-dark`,
  `signal-light`, `cobalt`. `.dark` stays in sync for the three dark themes so
  shadcn `dark:` utilities remain correct; `signal-light` runs without it.
- **Classic is the current UI, frozen.** It is the default and is styled exactly
  as today (the Relationship Intelligence Field directory). The redesign themes
  are additive; selecting Classic yields today's pixels.
- The redesign is driven by **theme-scoped CSS** (`[data-theme="…"] …`) plus a
  small set of stable **class hooks** already on the Directory DOM (`.xp-hero`,
  `.xp-searchbar`, `.xp-filter-panel`, `.xp-chip`, result-card wrappers). The DOM
  and copy stay identical across themes; what changes is background systems,
  surface hierarchy, card construction (borders/blur/shadow/tiles via
  pseudo-elements), hero composition (heading font/case/scale, search shell),
  filter presentation, button construction, spacing scale and motion.
- Where a reference needs a structural cue CSS can't express on the shared DOM
  (e.g. an icon-in-tile, a glass rim, a heading rule), it is added with
  `::before`/`::after` and theme-scoped layout — no new fields, no new routes.
- **Persistence:** `localStorage['xp-theme']` holds the four-value id; an inline
  pre-paint script sets `data-theme` + `.dark` before first paint (no flash).
  First visit follows OS light/dark (→ `classic` dark, or `signal-light`). The
  Appearance menu shows four preview cards; selection survives refresh.

The sections below are the build contract. If two themes ever share a hero
background, card treatment, filter styling, button styling, spacing rhythm or
surface hierarchy, that is a bug against this document.

---

## Theme 1 — Classic (legacy / current)

The current Xperience UI, preserved exactly. Listed here so the contrast with the
others is explicit; nothing about it changes.

1. **Page background** — near-black `#131315` flat, with the fine `xp-grid` dot
   motif. No ambient glow.
2. **Header** — near-black sticky bar, centred logo, hairline `white/10` bottom
   border, text nav links.
3. **Hero / search** — the Relationship Intelligence Field: cursor-reveal SVG
   graph, serif (Newsreader) sentence-case heading with a teal highlight, pill
   search bar on `black/40` with a coral submit.
4. **Filter panel** — one bordered `bg-card` panel, segmented scope control,
   outline pill chips, `Apply filters` secondary button.
5. **Result cards** — flat `bg-card`, 1px border, `rounded-xl`, portrait/monogram
   + name + meta + expertise pills; hover tints the border coral/teal.
6. **Buttons** — coral gradient primary (capsule in hero), bordered secondary.
7. **Typography** — Newsreader serif display, Plus Jakarta Sans body.
8. **Hover / focus** — border-tint on cards, coral focus ring.

---

## Theme 2 — Signal Dark (reference `_1`)

Cinematic, layered, immersive. The most "control-room" of the set.

1. **Page background** — deep charcoal → midnight vertical gradient
   (`#0e0f13` → `#07080b`). Two ambient assets: (a) a low-opacity full-width
   **network-line field** (SVG, teal+coral hairlines) bleeding behind the whole
   page, and (b) soft horizontal **light-streak glows** (teal left, coral right)
   drifting between content bands. Grain/vignette at the edges. Denser, more
   atmospheric than Classic's flat grid.
2. **Header** — **translucent** dark bar (`backdrop-blur`, `bg-white/[0.03]`,
   `border-white/8`), floating slightly inset from the top with rounded bottom
   corners so it reads as a HUD panel, not a solid masthead. Nav links gain a
   teal underline-on-hover. `CONTACT US`-style pill affordance styling carries to
   the primary header action.
3. **Hero / search** — full-bleed **cinematic hero band** (taller, ~64vh): the
   network field intensifies here with focal nodes; a dark scrim floors the
   bottom third for contrast. Heading becomes a **giant condensed uppercase**
   display (Archivo/Anton class), tight leading, left-aligned, white with a thin
   coral kicker rule above it. The search bar is a **wide translucent glass
   capsule** (frosted, teal inner ring on focus) sitting on the scrim, with the
   coral submit as a solid pill. Scope tabs render as **underlined segment tabs**
   under the hero, not a filled pill track.
4. **Filter panel** — a **translucent glass rail**: frosted panel with a hairline
   rim-light top border, grouped fieldsets separated by faint dividers, chips as
   **ghost outline pills** that fill with a teal-tinted glass on select. Feels
   like an overlay on the field, not an opaque card.
5. **Result cards** — **frosted glass cards**: `bg-white/[0.04]`,
   `backdrop-blur`, 1px `white/10` rim with a brighter top edge (inset
   highlight), generous padding, soft outer shadow. A faint teal/coral corner
   glow on the icon/portrait. Elevation reads as glass floating over the field.
6. **Buttons** — **solid coral→orange pill** primary with a soft outer coral glow
   on hover; secondary = translucent glass pill with `white/15` rim; ghost =
   teal text + arrow. Signal variant reserved for AI actions.
7. **Typography** — condensed uppercase grotesque display (Archivo/Anton), Plus
   Jakarta body; wide tracking on eyebrows and tab labels. Serif is retired here.
8. **Hover / focus** — cards lift (`translateY(-2px)`) and the rim brightens;
   glass elements gain a teal inner ring on focus; motion honours
   `prefers-reduced-motion` (glow/opacity only, no lift).

---

## Theme 3 — Signal Light (reference `_2`)

Bright, editorial, spacious. Depth via soft shadow, not blur.

1. **Page background** — warm ivory → pale-blue vertical wash
   (`#f6f7fb` → `#eef2f8`) with **very soft, low-opacity glowing network lines**
   (pale teal/coral) that read as a watermark, plus faint radial light behind the
   hero. Airy, lots of negative space; the widest spacing scale of the four.
2. **Header** — clean **white** bar with a soft bottom shadow (not a border),
   floating with a subtle inset; navy nav links, coral pill primary action. Reads
   as an institutional/editorial masthead. (Logo needs a dark-ink lockup here —
   see open item.)
3. **Hero / search** — bright, **magazine-style** hero: pale hero band, the
   network watermark drifting behind, a **deep-navy giant condensed uppercase**
   heading with an italic-serif or navy sub-line, generous top/bottom air. The
   search bar is a **large white pill with a soft drop shadow** (no blur), teal
   focus ring, coral submit. Scope tabs are **quiet text tabs** with a coral
   active underline. Editorial, not control-room.
4. **Filter panel** — a **white elevated card** with a soft shadow and larger
   internal spacing; section labels in small-caps navy; chips are **soft-filled
   pills** (pale surface, navy text) that go coral-tinted on select. Calm and
   roomy.
5. **Result cards** — **opaque white cards with real depth**: `rounded-2xl`, no
   visible border, layered soft shadow (`0 1px 2px`, `0 12px 30px -12px`), a
   faint coral/teal glow bloom behind the card on hover. Portrait/monogram sits
   in a soft-tinted circle. The most "card-like" of the four.
6. **Buttons** — **solid coral pill** primary (crisp, no glow), white secondary
   with navy text + hairline border and soft shadow; ghost = navy text + coral
   arrow. Buttons feel printed, not lit.
7. **Typography** — deep-navy condensed uppercase display (Archivo/Anton) paired
   with Newsreader for supporting/italic sub-lines; navy body at higher contrast;
   generous line-height. Editorial hierarchy.
8. **Hover / focus** — cards raise their shadow and reveal the glow bloom; pills
   deepen; focus is a 2px coral ring with a light offset. Motion is gentle
   (shadow/opacity), reduced-motion safe.

---

## Theme 4 — Cobalt Intelligence (reference `_3`)

Saturated, atmospheric, the most cinematic. Colour carries the surface.

1. **Page background** — **saturated royal-cobalt** field (`#0f2ea8`-family
   deepening to `#0a1f6b` at the edges), not near-black — the blue IS the
   surface. Atmospheric **glowing network lines** (teal + coral) and drifting
   star/particle sparks; a warm horizon glow behind the hero echoing the
   reference's sunset. Deep, immersive, "drenched" colour strategy.
2. **Header** — a **lighter cobalt** bar (raised above the body blue) with a pale
   hairline and a **pale/white pill** primary action — the header sits *above*
   the field rather than being darker than it, the inverse of Signal Dark.
3. **Hero / search** — full-bleed cobalt hero with the horizon glow and network
   lines; **white giant condensed uppercase** heading. The search bar is a
   **raised dark-cobalt panel** (not glass, not white) with an inner top
   highlight and a teal focus ring; submit is a **pale pill** with cobalt text +
   coral arrow (matching the reference's pale CTAs). Scope tabs are **pale-pill
   segments** on a translucent cobalt track.
4. **Filter panel** — a **raised dark-cobalt panel** (`#16255f`-ish) with rounded
   corners and a soft inner top-edge highlight; labels in pale blue; chips are
   **cobalt tiles** that light up with a teal rim + faint glow on select. Solid,
   layered, tactile — the opposite of Signal Dark's translucent rail.
5. **Result cards** — **solid raised cobalt cards** (`#16265f` on the `#12205a`
   body), `rounded-2xl`, subtle inner top highlight + soft drop shadow, and the
   signature **icon/portrait-in-tile**: the avatar/monogram sits inside its own
   rounded cobalt sub-tile with a teal/coral glow. Distinct from both the flat
   Classic card and the glass Signal-Dark card.
6. **Buttons** — **pale/white pill** primary (cobalt text, coral arrow) as the
   hero CTA — deliberately inverted from the coral-fill of the other themes;
   secondary = translucent cobalt pill with a pale rim; ghost = teal text. Coral
   is used as accent/arrow and for selected state, not as the button fill.
7. **Typography** — white condensed uppercase display (Archivo/Anton), pale-blue
   secondary text, Plus Jakarta body; slightly tighter tracking than Signal Dark
   for a denser, cinematic feel.
8. **Hover / focus** — cards brighten their fill a step and the tile glow
   intensifies; pale pills gain a soft shadow; focus is a teal ring on cobalt.
   Reduced-motion: glow/opacity only.

---

## Differentiation matrix (the same Directory, four ways)

| Dimension | Classic | Signal Dark | Signal Light | Cobalt Intelligence |
|---|---|---|---|---|
| **Background** | flat near-black + dot grid | charcoal→midnight gradient + network field + light-streaks | ivory→pale-blue wash + soft network watermark | saturated cobalt + horizon glow + particles |
| **Header** | solid near-black bar | translucent floating glass HUD | white editorial masthead + shadow | lighter-cobalt bar above the field |
| **Hero/search** | reveal graph, serif sentence-case, dark pill search | cinematic band, condensed uppercase, glass capsule search | magazine band, navy uppercase, white shadow pill search | cobalt band + horizon, white uppercase, raised cobalt search |
| **Filter panel** | one bordered card | translucent glass rail | roomy white elevated card | raised solid cobalt panel |
| **Result card** | flat bordered | frosted glass, rim-light | opaque white, soft-shadow depth | solid cobalt raised + icon-in-tile |
| **Buttons** | coral gradient / bordered | coral glow pill / glass pill | crisp coral pill / white pill | **pale** pill / translucent cobalt pill |
| **Display type** | Newsreader serif, sentence case | condensed **UPPERCASE** grotesque | navy condensed **UPPERCASE** + serif sub | white condensed **UPPERCASE** |
| **Depth cue** | border tint | blur + rim-light | drop shadow + glow bloom | fill-step + inner highlight + tile |
| **Surface hierarchy** | 2 levels (bg/card) | glass over field (translucent) | white float over ivory (shadow) | stacked cobalt tints (raised solids) |

Each row differs across all four columns; no hero background, card treatment,
filter styling, button styling, spacing rhythm or surface hierarchy is reused.

---

## Selector & persistence

- **Appearance menu** (header) lists four preview cards: Classic, Signal Dark,
  Signal Light, Cobalt Intelligence — each a true mini of that theme's
  background, surface, heading and CTA, so the differences are visible before
  selecting. Restrained selected state (coral ring + check).
- The binary sun/moon shortcut is retired (four themes aren't a light/dark
  toggle); the menu is the single control.
- `localStorage['xp-theme']` persists the choice; the pre-paint script restores
  `data-theme` + `.dark` with no flash. First visit → OS preference picks Classic
  (dark) or Signal Light.

## Resolved decisions

1. **Display font — Archivo.** The three redesign themes use Archivo for the
   condensed uppercase display heading (`--font-display`, `.xp-display`); Classic
   keeps Newsreader serif.
2. **Hero imagery — CSS/SVG network field.** No licensed-photo dependency. Dark
   themes (Signal Dark, Cobalt) keep the existing network graph, retinted +
   recomposed per theme; Signal Light gets a pale network watermark. A campus
   photo can be dropped behind the scrim later if supplied.
3. **Signal Light logo — dark-ink variant.** A dark `perience` + coral-X lockup
   is generated from the source and swapped in only under Signal Light's white
   header; the bright lockup stays for the three dark themes.
4. **Build sequence — Directory first.** Implement all four themes across the
   Directory (header, hero/search, filters, chips, cards, buttons, empty state),
   review, then extend the theme surfaces to profile/positions/admin.

## Addendum — two photographic themes (Stitch refs 1 & 2, faithful)

Two more themes recreate Stitch references `_1` and `_2` literally, with a real
campus photograph (Pexels, dusk city aerial → `public/hero-campus.jpg`):

- **Horizon Dark** — the campus photo full-bleed, darkened by a scrim, giant
  white uppercase heading with the teal highlight, a dim network graph overlaid,
  glass search + coral CTA. Reuses the **glass** surface (cards / filters / chips)
  and the translucent header, so below the hero it matches Signal Dark.
- **Horizon Light** — the same photo washed to bright ivory, deep-navy uppercase
  heading, white search pill + coral CTA, white header with the dark-ink logo.
  Reuses the **editorial** surface, matching Signal Light below the hero.

Mechanics: a `data-surface` attribute (`classic | glass | editorial | cobalt`)
is set alongside `data-theme`, so the card/filter/chip/scope/button surfaces are
shared between each network-field theme and its photo-hero twin; only the hero
differs (per `data-theme`). Six themes total; the Appearance menu shows a photo
thumbnail for the two Horizon themes. Selection persists; no flash.

### Hero token note

The hero's previously hard-coded colours (`#f2f0ec`, `black/40`, `white/15`) are
converted to `--hero-*` tokens (ink, muted, search bg/border/ink/placeholder) so
the same hero DOM renders dark for Classic/Signal-Dark/Cobalt and pale-navy for
Signal Light. The dark network layers are hidden under Signal Light in favour of
a pale watermark.
