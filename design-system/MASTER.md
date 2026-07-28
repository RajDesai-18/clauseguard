# ClauseGuard Design System

**Version 2.0** | July 2026

This document is the source of truth for ClauseGuard's visual language.
Lock a decision here before writing UI code. If the code and this
document disagree, one of them is wrong and the disagreement gets
resolved, never left to drift.

Values were measured from the Phase 10 design export (sixteen screen
files, desktop and mobile, both themes), then amended during
implementation where building revealed something the design could not.
Amendments are marked **[impl]** and explained rather than silently
applied.

---

## Philosophy

ClauseGuard reviews contracts for people who are not lawyers. The
interface has one job before any other: make someone trust a machine's
reading of a document they are about to sign.

That produces three commitments.

**Documents, not dashboards.** The subject is a piece of paper with
legal weight. The interface borrows from print: crisp edges, tight
radii, generous measure, typographic hierarchy doing the work that color
and boxes do elsewhere. It does not borrow from analytics tooling.

**Restraint is the trust signal.** Risk is communicated by a small,
strictly scoped palette on a small number of elements. An interface that
shouts everywhere cannot shout where it matters.

**Legibility over atmosphere in the app.** Marketing may have weather.
The application is a workbench: flat, quiet, readable for long stretches.

### What this is not

Not a SaaS template. Not a legal-tech skeuomorph (no faux parchment, no
gavel iconography, no serif-everything). Not a dashboard of card grids
and sparklines.

---

## Registers

Two registers. Most rules are shared; a few are not.

| | Marketing (`/`, `(auth)`) | Application (`(app)`) |
|---|---|---|
| Atmosphere | Radial washes, layered gradients, full elevation | Flat surfaces, `shadow-float-sm` on overlays only |
| Density | Generous, 104px section rhythm | Compact, 40px gutters |
| Serif accent | Once per page | Rare, usually zero |
| Type ceiling | 88px hero | 42px page title |
| Risk color | Specimen section only | Pills, clause marks, risk stat numbers |
| Nav type | `ui` (Outfit, sentence case) | `label-lg` (mono, uppercase) |

The split is **loose by intent**: both registers may draw on the full
token set, and the table describes typical usage rather than a hard
boundary. The one rule that is hard, in both registers, is risk color
scoping.

---

## Typography

### Families

| Role | Family | Weights | Notes |
|---|---|---|---|
| Display | **Instrument Sans** | 400 to 700 | Variable, `wdth` pinned to 100 |
| Body | **Outfit** | 100 to 900 | Variable |
| Mono | **Azeret Mono** | 100 to 900 | Variable |
| Accent | **Instrument Serif Italic** | 400 only | **Static font** |

All self-hosted as woff2 in `public/fonts/` with `font-display: swap`,
alongside their OFL license files. Never load from the Google CDN: it
costs a third-party connection on first paint and puts a font request on
the critical path.

**[impl] Two font facts that constrain usage:**

- **Instrument Sans has no weight 300.** The `@font-face` range must be
  `400 700`. Declaring `300 700` produces synthetic interpolation below
  400.
- **Instrument Serif Italic is static at 400.** Requesting 500 triggers
  synthetic bolding, a fake smeared weight the browser fabricates.
  `.font-editorial` is weight 400.

**On the display face.** v1.x used Space Grotesk, replaced in v2.0
because it has become a generic signifier of the developer-portfolio
aesthetic. Instrument Sans pairs with Instrument Serif as a designed
superfamily, so display and accent share a drawing logic. Gambetta is
retired.

### Scale

Measured at 1440, fluid via `clamp()` down to the 390 reference.

**Display (Instrument Sans, weight 500 unless noted)**

| Token | Size / line-height | Usage |
|---|---|---|
| `display-hero` | 88px / 1.02 | Landing hero, once per site |
| `display-1` | 44px / 1.1 | Landing section headings |
| `display-2` | 42px / 1.06 | App page titles |
| `display-3` | 30px / 1.12 | Sub-section headings |
| `display-4` | 27px / 1.15 | Card group headings |
| `display-5` | 22px / 1.15 | Panel headings |
| `title-md` | 17px / 1 | Card titles |
| `title-sm` | 15px / 1, weight 600 | Dense list titles |

**Body (Outfit)**

| Token | Size / line-height / weight | Usage |
|---|---|---|
| `prose-lg` | 17px / 1.55 / 300 | Landing lede |
| `prose` | 16px / 1.7 / 300 | Long-form, clause explanations |
| `prose-sm` | 15px / 1.7 / 300 | Secondary long-form |
| `ui` | 15px / 1.35 / 400 | Buttons, marketing nav, general UI |
| `ui-sm` | 14px / 1.4 / 400 | Dense UI, table cells |
| `ui-xs` | 13px / 1.4 / 400 | Captions, helper text |

Weight 300 for reading, 400 for interface. A 300-weight button label
reads as broken; a 400-weight paragraph reads as heavy.

**Mono (Azeret Mono)**

| Token | Size / weight / tracking | Usage |
|---|---|---|
| `label` | 10px / 500 / `.16em` | Section eyebrows, field labels, status |
| `label-lg` | 11px / 500 / `.14em` | App rail items, tab labels |
| `data` | 13px / 400 / `0` | IDs, hashes, timestamps, counts |
| `data-lg` | 15px / 500 / `0` | Stat figures |

`label` and `label-lg` are always uppercase; `data` never is.

**[impl] `label-lg` covers the application rail, not the marketing nav.**
The marketing nav uses `ui`: Outfit 15px, sentence case.

Mono carries the editorial voice in v2.0, roughly one label per distinct
region of a screen. It replaces the retired catalogue-number apparatus.

**Accent (Instrument Serif Italic)**

Approximately **once per page**, as emphasis inside a display or prose
line. Never a full heading, never a paragraph, never in app chrome,
never twice in one viewport.

### Tracking

| Context | Value |
|---|---|
| Display 60px+ | `-0.03em` to `-0.025em` |
| Display 22 to 59px | `-0.022em` to `-0.012em` |
| Display below 22px | `-0.008em` |
| Body | `0` |
| Mono labels | `.14em` to `.2em` |
| Mono data | `0` |

Display tracking was loosened from the design's measured values by about
`.01em`, because those were tuned against Space Grotesk and Instrument
Sans sets tighter.

---

## Color

### Token architecture

Three layers, and the boundaries matter.

1. **Raw values** live in `:root` and `.dark` in `globals.css`. Nothing
   outside `globals.css` references a hex.
2. **shadcn semantic names** (`--background`, `--foreground`, `--card`,
   `--border`, `--input`, `--ring`, `--muted`, `--accent`,
   `--destructive`) carry those values. Load-bearing: every shadcn
   primitive references them. Do not rename.
3. **ClauseGuard extensions** name concepts shadcn has no word for:
   `--rail`, `--field`, `--mark`, `--edge`, `--hi`, `--scrim`, the ink
   ladder, and the risk scale. Additive only.

**Never alias.** `--ground` is `--background`; two names for one value
is how a token system rots.

**Theme selector is `.dark`**, applied by next-themes to `<html>`, with
`:root` as light. The design export uses the inverse; that is a
mechanical inversion of values, not a design difference, and must not be
copied. `@custom-variant dark (&:is(.dark *))` and every shadcn
primitive depend on the `.dark` class.

### Surfaces

**[impl] Warmed one step ("Manila") in both themes.** The design's dark
ramp was a faintly olive neutral (R-B of 1) while its light ramp was
warm (R-B of 8), so the themes disagreed. Light now runs R-B 14, dark
R-B 5.

| Token | Light | Dark |
|---|---|---|
| `--background` | `#f8f4ea` | `#151410` |
| `--card` | `#fffdf6` | `#1c1b16` |
| `--card-raised` | `#f2ece0` | `#201e18` |
| `--rail` | `#eee8da` | `#12110d` |
| `--field` | `rgba(20,22,19,.03)` | `rgba(247,245,239,.04)` |
| `--hi` | `rgba(20,22,19,.045)` | `rgba(247,245,239,.06)` |
| `--mark` | `rgba(20,22,19,.11)` | `rgba(247,245,239,.14)` |
| `--scrim` | `rgba(20,22,19,.4)` | `rgba(8,9,7,.66)` |

`--rail` recedes from `--background` in both themes; the navigation
never floats.

**Known asymmetry.** Luminance separation between `--rail` and
`--background` is about 9.7 in light but 0.14 in dark: near black, small
RGB steps produce almost no perceived difference. The rail reads as a
panel in light and as an edge in dark. Dropping dark `--rail` to roughly
`#0d0c09` would bring it to about 0.9 if parity is wanted.

### Ink

A four-step ladder. Every text color in the product is one of these.

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--foreground` | `#141613` | `#f7f5ef` | Primary text |
| `--fg-2` | `rgba(20,22,19,.7)` | `rgba(247,245,239,.66)` | Body prose, secondary, **all mono labels** |
| `--fg-3` | `rgba(20,22,19,.5)` | `rgba(247,245,239,.44)` | Supporting metadata |
| `--fg-4` | `rgba(20,22,19,.34)` | `rgba(247,245,239,.3)` | Placeholders, disabled |

Light runs stronger at every step. Dark text on light needs more weight
for equal perceived contrast. Do not "simplify" these to matching values.

**[impl] Contrast warning.** `--fg-3` measures roughly **3.3:1**. That
clears WCAG AA Large (3:1) but **fails AA for normal text** (4.5:1). Use
it for supporting metadata only, never for anything load-bearing.
Raising light to `.62` and dark to `.52` would put both near 4.6:1.

`--fg-4` fails AA outright and is permitted only on non-essential text.

**[impl] Mono convention.** Mono labels sit one step stronger than the
equivalent prose: section eyebrows, field labels, and status text use
`--fg-2`. Small mono at wide tracking carries less ink per glyph than
the ladder assumes.

### Lines

**[impl] Raised one step in both themes.** The design's weights were
faint in practice, light especially.

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--border` | `rgba(20,22,19,.18)` | `rgba(247,245,239,.16)` | Standard borders |
| `--input` | `rgba(20,22,19,.18)` | `rgba(247,245,239,.16)` | Field borders |
| `--line-2` | `rgba(20,22,19,.07)` | `rgba(247,245,239,.07)` | Internal dividers |
| `--edge` | `rgba(20,22,19,.24)` | `rgba(247,245,239,.28)` | Emphasis, focus, active |

### Buttons

| Token | Light | Dark |
|---|---|---|
| `--btn-bg` (`--primary`) | `#141613` | `#f7f5ef` |
| `--btn-fg` (`--primary-foreground`) | `#f7f5ef` | `#141613` |

The primary button is always inverted ink, the highest-contrast element
on any screen. That is what lets a single CTA per view read without
color.

### Risk scale

**The hardest rule in this document.**

Green, amber, and coral appear **only** on:

1. Risk pills
2. Clause text highlights in the analysis view
3. Risk stat numbers on Dashboard and Contract

Never in navigation, buttons, links, page chrome, focus rings, progress
indicators, or on marketing pages outside the Specimen section.

This is the first rule an exploratory redesign breaks. Check it
explicitly at the end of every screen.

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--green` | `#7ba36f` | `#7ba36f` | Pill fill, low |
| `--amber` | `#d6a442` | `#d6a442` | Pill fill, medium |
| `--coral` | `#e06a54` | `#e06a54` | Pill fill, high |
| `--green-ink` | `#4f7a45` | `#8fb383` | Risk text on page background |
| `--amber-ink` | `#8f6612` | `#d6a442` | Risk text on page background |
| `--coral-ink` | `#b8442c` | `#e8846f` | Risk text on page background |
| `--green-tint` | `rgba(123,163,111,.2)` | `rgba(123,163,111,.14)` | Clause highlight |
| `--amber-tint` | `rgba(214,164,66,.24)` | `rgba(214,164,66,.16)` | Clause highlight |
| `--coral-tint` | `rgba(224,106,84,.2)` | `rgba(224,106,84,.16)` | Clause highlight |
| `--pill-fg` | `#141613` | `#141613` | Text on a filled pill |

The structure encodes the rule:

- **Base hues are theme-invariant.** The risk hue is a fact about the
  risk, not about the theme.
- **`-ink` variants are theme-specific**, because risk *text* must stay
  legible against a changing background. A hue that reads on charcoal is
  unreadable on ivory.
- **`--pill-fg` is invariant**, because pill fills are.

Use a `-tint` behind text, a base hue only for a filled pill with
`--pill-fg` on it, and `-ink` for colored text on a normal background.

### Danger

Generic destructive UI is **not** on the risk scale, so that "this
action is destructive" never reads as "this clause is high risk."

| Token | Light | Dark |
|---|---|---|
| `--destructive` | `#c2402c` | `#d9503a` |
| `--destructive-ink` | `#b03a26` | `#e2705c` |

---

## Risk vocabularies

**[impl]** Two vocabularies map onto the same three tokens. A frequent
source of type errors.

| Level | Clause (`risk_level`) | Contract (`overall_risk`) | Token | In-app label |
|---|---|---|---|---|
| High | `red` | `high` | `risk-high` | High risk |
| Medium | `yellow` | `medium` | `risk-med` | Medium risk |
| Low | `green` | `low` | `risk-low` | Standard / Low |

`ClauseRiskLevel` is `"green" | "yellow" | "red"`. Comparing a clause's
`risk_level` against `"high"` is always a bug.

The landing Specimen labels medium risk "Worth a look" while the app
says "Medium risk". Deliberate: marketing speaks to someone who has not
used the product.

---

## Elevation, shadow, gradient

**Amendment to v1.x.** v1.4 prohibited drop shadows outright. v2.0
permits shadows and gradients, recorded as a deliberate reversal.

### Shadow

**[impl] Three depths, not two.** The specimen card is the deepest
element on the site and the design specifies `0 30px 70px`, which
neither original depth covered.

| Utility | Raw token | Light | Dark |
|---|---|---|---|
| `shadow-float-sm` | `--elevation-sm` | `0 8px 20px rgba(20,22,19,.07)` | `0 10px 24px rgba(0,0,0,.3)` |
| `shadow-float` | `--elevation` | `0 16px 36px rgba(20,22,19,.1)` | `0 18px 44px rgba(0,0,0,.45)` |
| `shadow-float-lg` | `--elevation-lg` | `0 30px 70px rgba(20,22,19,.12)` | `0 30px 70px rgba(0,0,0,.45)` |

**[impl] Naming.** Raw values live on `--elevation*`; `@theme inline`
maps them to `--shadow-float*`. `--shadow`/`--shadow-sm` are not used:
they collide with Tailwind v4's shadow namespace and would be
self-referential. The `float` in the name is the rule restated at the
call site: `shadow-float` on a static card should read as wrong when you
type it.

Light shadows are warm, never pure black. Black on ivory reads as dirt.

Shadows are for things that genuinely float: dropdowns, popovers,
dialogs, toasts, drag states.

**Static cards do not get shadows** in the application register.
**[impl]** In the marketing register the specimen card and the
engineering cards carry elevation as a deliberate part of the
composition. That exception does not travel into the app.

### Gradient

**[impl] Eight utilities, not two.**

| Utility | Purpose |
|---|---|
| `.bg-wash` | Atmospheric radial, anchored top-left (12% 0%) |
| `.bg-wash-center` | Same, top-centre (50% 0%). Auth screens. |
| `.bg-wash-right` | Same, top-right (80% 0%). Engineering section. |
| `.bg-wash-hero` | Three-stop radial, deeper. Landing hero only. |
| `.bg-lift` | Card descending to ground. Raised panels. |
| `.bg-lift-page` | Ground rising to card. Full-section backgrounds. |
| `.bg-band` | One surface step. Pairs with `.surface-invert`. |
| `.surface-invert` | Locally flips core tokens: a light band on the dark page, dark on the light one. Children use ordinary utilities. |

All are built from tokens and fall to `transparent` over a solid token.
**Never hardcode gradient stops**: a hex-stop gradient will not survive
a theme switch. Vertical or radial only, single hue family. The palette
has one; a gradient introducing a second is off system.

---

## Radius

**2px. Everywhere.** Buttons, cards, inputs, pills, dialogs, dropzones.
`rounded-full` for avatars only.

All five Tailwind radius rungs resolve to 2px, so a `rounded-lg` inside
an untouched shadcn primitive still obeys the rule.

There is no radius scale, and that is the point. Documents have square
corners. The avatar exception exists because a square avatar reads as a
broken image.

---

## Spacing and layout

8px grid; all values are multiples of 4 or 8. Where the design uses an
odd value, round to the grid unless the odd value is doing something a
rounded one cannot.

### Named spacing

| Token | Value | Usage |
|---|---|---|
| `space-tight` | 16px | Label to heading, heading to body |
| `space-normal` | 32px | Body to content block, card internals |
| `space-loose` | 64px | Major blocks within a section |

### Section rhythm (marketing)

| Breakpoint | Vertical | Horizontal |
|---|---|---|
| base (390) | 52px | 20px |
| md (768) | 72px | 40px |
| lg (1024) | 88px | 56px |
| xl (1280+) | 104px | 72px |

The md and lg rows are interpolated; only 390 and 1440 were designed.

No `min-h-screen` on any section. Reversed in v1.1 for producing
irregular gaps on wide monitors; the reversal stands.

### Containers

| Context | Max width |
|---|---|
| Page wrapper | 1400px |
| Marketing section inner | 1080px |
| Prose measure | 640px |
| Auth card | 452px |
| App content | 1280px, 40px gutters |

Prose never exceeds 640px regardless of viewport. Clause explanations
are read in full and long measures destroy that.

### App gutters

40px desktop, 20px tablet, 16px mobile. The rail is fixed width and
outside the gutter.

---

## Responsive strategy

Two reference viewports were designed: **390** and **1440**. Everything
between is interpolation, and these rules exist so the interpolation is
consistent rather than improvised per screen.

Breakpoints are Tailwind defaults; treat `md` as the layout hinge.

1. **Navigation.** Below `md`, the app rail becomes a bottom bar, never
   a squeezed rail. The marketing nav drops its links entirely, keeping
   the logo and Sign in; all three links are same-page anchors reachable
   by scrolling.
2. **Tables become cards or drop columns.** Never horizontally scroll a
   table on mobile.
3. **Two columns become one** at `md`, in reading order: primary
   content first.
4. **Type steps down one rung**, not proportionally. Use `clamp()`
   between the two reference values.
5. **Gutters** 72 to 40 to 20 (marketing), 40 to 20 to 16 (app).
6. **Touch targets** 44px minimum below `md`.
7. **Mono labels stay put.** They do not shrink below 10px. If a label
   does not fit, the layout is wrong, not the label.

All eight screens have measured mobile designs. There are no gaps to
improvise.

---

## Motion

Carried forward from v1.4 unchanged.

```
--ease-out-strong:    cubic-bezier(0.23, 1, 0.32, 1)
--ease-in-out-strong: cubic-bezier(0.77, 0, 0.175, 1)
--ease-drawer:        cubic-bezier(0.32, 0.72, 0, 1)
```

| Interaction | Duration |
|---|---|
| Button press | 100 to 160ms |
| Hover | 150 to 200ms |
| Dropdown, popover | 150 to 250ms |
| Modal, drawer | 200 to 500ms |
| Focus ring | 150ms |

- `ease-out-strong` for hover, press, and enter transitions
- `ease-in-out-strong` for on-screen movement and morphing
- Never `ease-in` on UI; it feels sluggish
- No mount animations, no scroll-reveal, no page-load choreography
- `prefers-reduced-motion` respected at the global CSS layer

The no-scroll-reveal rule holds despite the marketing register gaining
atmosphere. Gradients are static. Progressive reveal is the single most
common way a considered design starts feeling like a template.

**The one exception** is the pipeline progress tracker, where the active
marker pulses because that pulse is what communicates work is happening.
Opacity only, never transform.

---

## Interaction states

Every interactive element defines all five: default, hover, active,
focus, disabled. A component missing one is incomplete.

### Primary button (inverted ink)

| State | Treatment |
|---|---|
| Default | `--btn-bg` / `--btn-fg` |
| Hover | 90% opacity |
| Active | 88% opacity, no transform |
| Focus | 2px `--edge` ring, 2px offset |
| Disabled | 40% opacity, `cursor: not-allowed` |

### Ghost button

| State | Treatment |
|---|---|
| Default | Transparent, 1px `--edge`, `--fg-2` |
| Hover | `--hi` fill, border to `--foreground/50`, ink to `--foreground` |
| Active | `--field` fill |
| Focus | 2px `--edge` ring, 2px offset |
| Disabled | 40% opacity |

### Input

Underline, not boxed: transparent background with a 1px `--border`
bottom edge.

| State | Treatment |
|---|---|
| Default | `--border` underline |
| Focus | `--foreground` underline, no ring, no width change |
| Error | `--destructive` underline, message in `--destructive-ink` |
| Disabled | 50% opacity |

Focus must not change the border width: growing it and compensating
with padding is a 1px layout shift on every field.

### Row and card (interactive)

| State | Treatment |
|---|---|
| Default | `--card`, 1px `--border` |
| Hover | `--hi` overlay, border to `--edge` |
| Active | `--field` |
| Focus | 2px `--edge` ring, inset |

**No transform on hover.** No lift, no scale, no translate. Elements
change color and border, never position. This is the most consistent
signal that the interface is a document surface and not a card dashboard.

### Focus

Always a 2px `--edge` ring at 2px offset. Never a color, never a glow,
never removed. Must be visible on every interactive element including
custom controls.

---

## Landing page composition

No pricing section.

| Order | Section | Anchor | Notes |
|---|---|---|---|
| 1 | Nav | | Product, How it works, Engineering, Sign in |
| 2 | Hero | `#hero` | |
| 3 | Specimen | `#product` | Only place risk color appears in marketing |
| 4 | How it works | `#how` | Carries the trial and BYOK line |
| 5 | Trust | | Inverted band |
| 6 | Engineering | `#engineering` | |
| 7 | Footer | | |

### Copy constraints

**Never state a metric that has not been measured.** The "30 to 50% of
clauses recognized from cache" figure was a design target and must not
reappear. The truthful claim is the mechanism: a semantic cache and
forty market-standard clause templates are checked before any model
call.

The same rule killed "the 99% of people who don't have a lawyer."

**Claims about deployed infrastructure must match what is deployed.**
The Engineering section describes real components. If a component is
removed, the copy changes in the same commit.

The trial line is "Two free analyses · No card required" and must match
what the server enforces.

**Only link to routes that exist.** v1 shipped five footer links to
routes that 404'd.

---

## App chrome

### Layout

Fixed left rail (212px expanded, 72px collapsed), 64px top bar, fluid
content at 40px gutters. Collapsed state persists via cookie so the
server-rendered rail paints at the correct width.

Rail uses `--rail`. Items are `label-lg` mono, uppercase, `--fg-3`
inactive and `--foreground` active.

**[impl] Active state** is a 2px `--foreground` left border plus a
`--mark` wash. The design specified `--hi`, which at 4.5% was invisible
in light mode.

**[impl] Rail item padding is 18px**, not the design's 20px: the 2px
active border consumes 2px, and matching 20px would misalign active
against inactive.

Top bar shows the page title on desktop and the logo on mobile, where
the rail is a bottom bar and the wordmark has nowhere else to live.

### Type in app chrome

- Page titles: `display-2`, stepping to 30px below `md`
- Card titles: `title-md`
- Table headers: `label` mono, uppercase
- Body: `prose`
- Metadata, IDs, timestamps: `data` mono

### Anti-patterns specific to app chrome

- Risk color in the rail, top bar, or buttons
- Shadows on static cards
- Serif accent (rare to never)
- Icon-only controls without an accessible label
- More than one primary button visible at once

---

## Auth chrome

452px card on `.bg-wash-center`, centered, single column. Logo mark,
heading in `display-3`, form, alternate action below the card.

The most conversion-sensitive surface in the product and the least
appropriate place for invention. Keep it plain.

- One primary action per screen
- Errors inline under the field, `--destructive-ink`, never a toast
- Google OAuth is a ghost button carrying **Google's official multicolor
  mark**, as their identity guidelines require. The prohibition is on
  Google's brand blue as a fill, not on the mark itself.
- No risk color, no serif accent
- The logo mark links home; it is the only exit from these screens

---

## Component directory

Every folder under `components/` is either a **route name** or a
**kind**. If you cannot name the route or the kind, it does not get a
folder.

```
components/
├── ui/          primitives, cta-button, logo, risk-pill, status-badge
├── shell/       rail, rail-icons, rail-context, top-bar, account-menu,
│                keyboard-shortcuts
├── site/        marketing nav, footer
├── sections/    hero, specimen, how-it-works, trust, engineering
├── system/      error-state, error-layout, back-button, theme-provider
├── auth/        auth-card, auth-input, google-button, login/signup forms
├── dashboard/   dossier
├── upload/      upload-dropzone, trial-meter, progress-tracker
├── contract/    contract-detail-view, clause-card, clause-list
├── search/      search-view
└── settings/    settings-view, api-keys-section
```

Tests are colocated in `__tests__/` beside the components they cover.

### Components with logic that must not regress

`use-contract-stream.ts`, `api-keys-section.tsx`, `upload-dropzone.tsx`,
`settings-view.tsx`, the dossier delete flow, and `api-client.ts`. These
may be restyled and restructured, but their behavior is covered by tests
and backend contracts. Changes to what they *do* are deliberate
decisions, never side effects of a layout change.

---

## Known capability gaps

**[impl] Clause highlights are not implemented.** The design tints the
specific phrase that triggered a risk score, in both the analysis view
and search results. The API returns `original_text` as a plain string
with no annotation offsets, so there is nothing to key a highlight from.
Implementing it requires the scoring step to return character ranges.
Until then clause text renders plain and the risk pill carries the
signal.

**[impl] Progress is stage-based, not percentage-based.** The design
shows `62%`. No progress figure exists in the API, so the dashboard
fills its bar by pipeline stage and labels it with the stage name. Do
not reintroduce a percentage without a real one behind it.

**[impl] "Load more" is not implemented.** The dashboard fetches 50
contracts in one request. The counter renders; the button does not,
because it would imply pagination that does not exist.

---

## Anti-patterns

### Retired in v2.0

- **Bond paper texture.** Removed for aesthetics and performance; two
  full-viewport `feTurbulence` layers stalled the renderer.
- **Catalogue numbers** (`No. 001`). Mono labels carry the editorial
  voice now.
- **Colophon sign-offs** and `Vol. 1 / Issue 4` footer flourishes.
- **Serif in every H1.** Once per page, as an accent inside a line.
- **Space Grotesk** and **Gambetta**.

### Standing prohibitions

- Risk color outside pills, clause highlights, and risk stat numbers
- Radius above 2px (avatars excepted)
- Transform on hover
- Shadows on static cards *in the application register*
- **Eye icons** on password fields. **[impl]** A mono Show/Hide text
  toggle is permitted and preferred: more legible, more accessible.
- Inter, Roboto, or system font stacks as a primary face
- Purple, violet, or blue-to-pink gradients
- Hardcoded hex outside `globals.css`
- Hardcoded gradient stops that will not theme
- `--fg-3` or `--fg-4` on text a user must read
- Scroll-triggered reveal animations
- More than one primary button per view
- Fabricated metrics, or claims about infrastructure that is not deployed
- Links to routes that do not exist

### Numbering

**[impl]** The retirement covers *sequence indices* (`No. 001`,
`No. 002`). Numbers that carry meaning are fine: the error pages'
`No. 404` and `No. 500` are HTTP status codes, and the clause list's
`§ 7` is a document reference.

---

## When extending

1. **Check whether a token exists.** Most new needs are an existing
   token used in a new place.
2. **If a new token is genuinely needed**, add it to both themes in
   `globals.css` and document it here in the same commit.
3. **Never alias.** If it maps to a shadcn name, use the shadcn name.
4. **Risk color is closed.** A fourth level, or use in a new location,
   is a design system change requiring an explicit decision here first.
5. **New component goes in a route folder or a kind folder.** If neither
   fits, it is probably two components.
6. **Both themes, every time.** A component that only works in dark is
   unfinished.
7. **All five interaction states**, or the component is unfinished.
8. **Verify claims before writing copy.** If the UI asserts something
   about the system, confirm the system does it.

---

## Changelog

### v2.0 (July 2026, Phase 10)

Full visual revamp, written from measured values in the Phase 10 design
export and amended during implementation.

**Amendments to prior rules**

- Shadows permitted (v1.4 prohibited them outright), at three depths,
  restricted to genuinely floating elements plus two named marketing
  exceptions.
- Gradients permitted, restricted to eight token-based utilities.
- Display face changed from Space Grotesk to Instrument Sans.
- Accent serif changed from Gambetta to Instrument Serif Italic.

**Added**

- Two-register model, loose by intent
- Full two-theme token table with the three-layer architecture
- Risk scale restructured: theme-invariant hues, theme-specific ink, tints
- Separate `--danger` scale for destructive UI
- Risk vocabularies (clause vs contract)
- Responsive strategy from measured 390 and 1440 designs
- Known capability gaps
- Component directory reflecting the Phase 10 reorganization

**Removed**

- Bond paper texture; editorial apparatus (catalogue numbers, colophons,
  volume markers); Space Grotesk; Gambetta

**Implementation amendments**

- Elevation: two depths to three, utilities named `shadow-float*`
- Static-card shadow prohibition scoped to the application register
- `.bg-lift` corrected: descends card to ground
- Gradient utilities expanded from two to eight
- Surface ramp warmed one step ("Manila") in both themes
- Border weights raised one step in both themes
- Rail active fill changed from `--hi` to `--mark`; padding 20px to 18px
- Mono labels sit at `--fg-2`
- Marketing nav uses `ui`, not `label-lg`
- Password anti-pattern clarified: eye icons, not reveal toggles
- Numbering anti-pattern clarified: sequence indices, not meaningful numbers
- Instrument Sans has no weight 300; Instrument Serif Italic is static 400

**Unchanged from v1.4**

- Motion: easing curves, durations, no-scroll-reveal
- 2px radius, 8px spacing grid, no `min-h-screen` on sections
- Risk color scoping (restated more strictly)

### v1.4 and earlier

Bond paper editorial system, shipped Phase 4 and refined through v1.4.
Dark editorial with warm ivory and charcoal, paper texture, Space
Grotesk display, Gambetta serif accent, shadows prohibited.

---

## Open items

- **`--fg-3` fails WCAG AA** at roughly 3.3:1. Raising light to `.62`
  and dark to `.52` fixes it but touches every screen.
- **Breakpoint interpolation at 768 and 1024 is unverified.** Only 390
  and 1440 were designed.
- **Dark rail separation** is effectively zero in luminance terms.
- **Display tracking** was derived, not measured, against Instrument
  Sans. Worth a pass on the hero.