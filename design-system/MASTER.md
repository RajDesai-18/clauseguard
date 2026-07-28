# ClauseGuard Design System

**Version 2.0** | July 2026

This document is the source of truth for ClauseGuard's visual language. Lock a
decision here before writing UI code. If the code and this document disagree,
this document is wrong and must be updated, or the code is wrong and must be
fixed. Never let them drift silently.

Values in this document were measured from the Claude Design export
(`Responsive_design_system_setup`, sixteen screen files covering desktop and
mobile at both themes), not estimated from screenshots. Where a value is
derived rather than measured, it says so.

---

## Philosophy

ClauseGuard reviews contracts for people who are not lawyers. The interface has
one job before any other: make someone trust a machine's reading of a document
they are about to sign.

That produces three commitments.

**Documents, not dashboards.** The product's subject is a piece of paper with
legal weight. The interface borrows from print: crisp edges, tight radii,
generous measure, typographic hierarchy doing the work that color and boxes do
elsewhere. It does not borrow from analytics tooling.

**Restraint is the trust signal.** Risk is communicated by a small, strictly
scoped palette applied to a small number of elements. An interface that shouts
everywhere cannot shout where it matters.

**Legibility over atmosphere in the app.** Marketing may have weather.
The application is a workbench: flat, quiet, and readable for long stretches.

### What this is not

Not a SaaS template. Not a legal-tech skeuomorph (no faux parchment, no gavel
iconography, no serif-everything). Not a dashboard with card grids and
sparklines.

---

## Registers

There are two registers. Most rules are shared. A few are not.

| | Marketing (`/`, `(auth)`) | Application (`(app)`) |
|---|---|---|
| Atmosphere | Radial washes, layered gradients, full `--shadow` | Flat surfaces, `--shadow-sm` on overlays only |
| Density | Generous, 104px section rhythm | Compact, 40px gutters |
| Serif accent | Once per page | Rare, usually zero |
| Type ceiling | 88px hero | 42px page title |
| Risk colors | Only in the Specimen section | Pills, clause marks, risk stat numbers |

The split is **loose by intent**. Both registers may draw on the full token set;
the table describes typical usage, not a hard boundary. The one rule that is
hard, in both registers, is risk color scoping. See Color.

---

## Typography

### Families

| Role | Family | Weights | Source |
|---|---|---|---|
| Display | **Instrument Sans** | 400, 500, 600 | OFL, self-hosted woff2 |
| Body | **Outfit** | 300, 400, 500 | OFL, self-hosted woff2 |
| Mono | **Azeret Mono** | 400, 500 | OFL, self-hosted woff2 |
| Accent | **Instrument Serif Italic** | 400 | OFL, self-hosted woff2 |

Self-hosted as woff2 in `public/fonts/` with `font-display: swap`. Never load
from the Google CDN: it costs a third-party connection on first paint and puts
a font request on the critical path.

**On the display face.** v1.x used Space Grotesk. It was replaced in v2.0
because it has become a generic signifier of the developer-portfolio aesthetic,
which is a real cost for a piece whose job is to stand out. Instrument Sans
pairs with Instrument Serif as a designed superfamily, so display and accent
share a drawing logic rather than being two unrelated picks.

**Gambetta is retired.** Removed from `public/fonts/` and from `globals.css`.

### Scale

Measured at the 1440px reference viewport. Sizes are fluid via `clamp()`
between the 390px and 1440px reference designs.

**Display (Instrument Sans, weight 500 unless noted)**

| Token | Size / line-height | Usage |
|---|---|---|
| `display-hero` | 88px / 1.02 | Landing hero, once per site |
| `display-1` | 44px / 1.1 | Landing section headings |
| `display-2` | 42px / 1.06 | App page titles (Dashboard, Settings) |
| `display-3` | 30px / 1.12 | Sub-section headings |
| `display-4` | 27px / 1.15 | Card group headings |
| `display-5` | 22px / 1.15 | Panel headings |
| `title-md` | 17px / 1 | Card titles |
| `title-sm` | 15px / 1, weight 600 | Dense list titles, table headers |

**Body (Outfit)**

| Token | Size / line-height / weight | Usage |
|---|---|---|
| `prose-lg` | 17px / 1.55 / 300 | Landing lede paragraphs |
| `prose` | 16px / 1.7 / 300 | Long-form body, clause explanations |
| `prose-sm` | 15px / 1.7 / 300 | Secondary long-form |
| `ui` | 15px / 1.35 / 400 | Buttons, form labels, general UI |
| `ui-sm` | 14px / 1.4 / 400 | Dense UI, table cells |
| `ui-xs` | 13px / 1.4 / 400 | Captions, helper text |

Weight 300 for reading, 400 for interface. Do not mix: a 300-weight button
label reads as broken, a 400-weight paragraph reads as heavy.

**Mono (Azeret Mono)**

| Token | Size / weight / tracking | Usage |
|---|---|---|
| `label` | 10px / 500 / `.16em` | Section eyebrows, field labels, status text |
| `label-lg` | 11px / 500 / `.14em` | Nav items, tab labels |
| `data` | 13px / 400 / `0` | IDs, hashes, timestamps, counts |
| `data-lg` | 15px / 500 / `0` | Stat figures |

All `label` and `label-lg` usage is uppercase. `data` is never uppercase.

Mono carries the editorial voice in v2.0. It is used heavily and deliberately,
roughly one label per distinct region of a screen. It replaces the retired
catalogue-number apparatus (see Anti-patterns).

**Accent (Instrument Serif Italic)**

Approximately **once per page**, as a deliberate emphasis inside a display or
prose line. Never a full heading, never a full paragraph, never in the app
chrome, never twice in one viewport.

### Tracking

| Context | Value |
|---|---|
| Display 60px and above | `-0.03em` to `-0.02em` |
| Display 22px to 59px | `-0.028em` to `-0.015em` |
| Display below 22px | `-0.01em` |
| Body | `0` |
| Mono labels | `.14em` to `.2em` |
| Mono data | `0` |

**Derived, needs a visual pass.** The measured values above came from a
Space Grotesk design. Instrument Sans sets somewhat tighter, so display
tracking will likely need to loosen by roughly `.01em`. Tune on the landing
hero first, then propagate. Record the final values here once settled.

---

## Color

### Token architecture

Three layers, and the boundaries matter.

1. **Raw values** live in `:root` and `.dark` in `globals.css`. Nothing outside
   `globals.css` references a hex value directly.
2. **shadcn semantic names** (`--background`, `--foreground`, `--card`,
   `--border`, `--input`, `--ring`, `--muted`, `--accent`, `--destructive`)
   carry those values. These names are load-bearing: every shadcn primitive
   references them. Do not rename them.
3. **ClauseGuard extensions** add names for concepts shadcn has no word for:
   `--rail`, `--field`, `--mark`, `--edge`, `--hi`, `--scrim`, and the risk
   scale. These are additive only.

**Never alias a shadcn name.** `--ground` is `--background`; giving one value
two names is how a token system rots. If a design token maps cleanly onto an
existing shadcn name, use the shadcn name and delete the alias.

**Theme selector is `.dark`**, applied by next-themes to `<html>`, with `:root`
as light. The design export uses the inverse (`:root` dark, `[data-cg="light"]`
light). That is a mechanical inversion of values, not a design difference, and
must not be copied: `@custom-variant dark (&:is(.dark *))` and every shadcn
primitive depend on the `.dark` class.

### Surfaces

| Token | Light | Dark |
|---|---|---|
| `--background` | `#f7f5ef` | `#141613` |
| `--card` | `#fffefa` | `#1b1e1a` |
| `--card-raised` | `#f2efe6` | `#1e211c` |
| `--rail` | `#f0ede4` | `#111310` |
| `--field` | `rgba(20,22,19,.03)` | `rgba(247,245,239,.04)` |
| `--hi` | `rgba(20,22,19,.045)` | `rgba(247,245,239,.06)` |
| `--mark` | `rgba(20,22,19,.11)` | `rgba(247,245,239,.14)` |
| `--scrim` | `rgba(20,22,19,.4)` | `rgba(8,9,7,.66)` |

`--rail` is darker than `--background` in dark mode and lighter in light mode.
The navigation rail recedes in both themes; it does not float.

### Ink

A four-step ladder. Every text color in the product is one of these four.

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--foreground` | `#141613` | `#f7f5ef` | Primary text |
| `--fg-2` | `rgba(20,22,19,.7)` | `rgba(247,245,239,.66)` | Body prose, secondary |
| `--fg-3` | `rgba(20,22,19,.5)` | `rgba(247,245,239,.44)` | Captions, inactive nav |
| `--fg-4` | `rgba(20,22,19,.34)` | `rgba(247,245,239,.3)` | Placeholders, disabled |

Light mode runs slightly stronger at every step (`.7/.5/.34` against
`.66/.44/.3`). Dark text on light needs more weight to hold at the same
perceived contrast. Do not "simplify" these to matching values.

`--fg-4` fails WCAG AA for body text and is only permitted on non-essential
text: placeholders, disabled labels, decorative metadata. Anything a user must
read to complete a task uses `--fg-3` or stronger.

### Lines

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--border` | `rgba(20,22,19,.14)` | `rgba(247,245,239,.13)` | Standard borders |
| `--line-2` | `rgba(20,22,19,.07)` | `rgba(247,245,239,.07)` | Internal dividers |
| `--edge` | `rgba(20,22,19,.24)` | `rgba(247,245,239,.28)` | Emphasis, focus, active |

### Buttons

| Token | Light | Dark |
|---|---|---|
| `--btn-bg` | `#141613` | `#f7f5ef` |
| `--btn-fg` | `#f7f5ef` | `#141613` |

The primary button is always inverted ink. It is the highest-contrast element
on any screen, which is what makes a single CTA per view legible without color.

### Risk scale

**The hardest rule in this document.**

Green, amber, and coral appear **only** on:

1. Risk pills (`risk-pill.tsx`)
2. Clause text highlights in the analysis view
3. Risk stat numbers on Dashboard and Contract

They never appear in navigation, buttons, links, page chrome, focus rings,
progress indicators, icons outside the three cases above, or on the marketing
pages outside the Specimen section.

This is the first rule an exploratory redesign breaks. Check it explicitly at
the end of every screen.

| Token | Light | Dark | Usage |
|---|---|---|---|
| `--green` | `#7ba36f` | `#7ba36f` | Pill fill, low risk |
| `--amber` | `#d6a442` | `#d6a442` | Pill fill, medium risk |
| `--coral` | `#e06a54` | `#e06a54` | Pill fill, high risk |
| `--green-ink` | `#4f7a45` | `#8fb383` | Risk text on page background |
| `--amber-ink` | `#8f6612` | `#d6a442` | Risk text on page background |
| `--coral-ink` | `#b8442c` | `#e8846f` | Risk text on page background |
| `--green-tint` | `rgba(123,163,111,.2)` | `rgba(123,163,111,.14)` | Clause highlight |
| `--amber-tint` | `rgba(214,164,66,.24)` | `rgba(214,164,66,.16)` | Clause highlight |
| `--coral-tint` | `rgba(224,106,84,.2)` | `rgba(224,106,84,.16)` | Clause highlight |
| `--pill-fg` | `#141613` | `#141613` | Text on a filled pill |

Note the structure, which encodes the rule:

- **Base hues are theme-invariant.** The risk hue is a fact about the risk, not
  about the theme.
- **`-ink` variants are theme-specific**, because risk *text* must stay legible
  against a changing background. Light mode darkens substantially
  (`#4f7a45` against `#8fb383`); a hue that reads on charcoal is unreadable on
  ivory.
- **`--pill-fg` is invariant**, because pill fills are invariant.

Use a `-tint` for a surface behind text. Use a base hue only for a filled pill
with `--pill-fg` on it. Use `-ink` for colored text on a normal background.

### Danger

Generic destructive UI (delete confirmations, error banners, failed states) is
**not** on the risk scale. It has its own token so that "this action is
destructive" never reads as "this clause is high risk."

| Token | Light | Dark |
|---|---|---|
| `--danger` | `#c2402c` | `#d9503a` |
| `--danger-ink` | `#b03a26` | `#e2705c` |

---

## Elevation, shadow, gradient

**Amendment to v1.x.** v1.4 prohibited drop shadows outright. v2.0 permits
shadows and gradients. This is recorded as a deliberate reversal, not drift.

### Shadow

| Token | Light | Dark |
|---|---|---|
| `--shadow` | `0 16px 36px rgba(20,22,19,.1)` | `0 18px 44px rgba(0,0,0,.45)` |
| `--shadow-sm` | `0 8px 20px rgba(20,22,19,.07)` | `0 10px 24px rgba(0,0,0,.3)` |

Two depths only. Anything needing a third depth is over-layered.

Light-mode shadows are warm (`rgba(20,22,19,...)`, not pure black) and
substantially softer. A pure-black shadow on ivory reads as dirt.

Shadows are for things that genuinely float: dropdowns, popovers, dialogs,
toasts, drag states. **Static cards do not get shadows.** Cards are separated
by `--border` and surface value. This is what keeps the app reading as a flat
workbench while still allowing real elevation where elevation is real.

### Gradient

Two sanctioned patterns.

**Atmospheric wash**, for section and page backgrounds:

```css
background: radial-gradient(95% 45% at 12% 0%, var(--hi) 0%, transparent 68%),
            var(--background);
```

Anchored at the top edge (`at X 0%`), built from `var(--hi)` so it themes
automatically, always falling to `transparent` over a solid token. Never
hardcode gradient stops: a hex-stop gradient will not survive a theme switch.

**Surface lift**, for raised panels:

```css
background: linear-gradient(180deg, var(--card) 0%, var(--card-raised) 100%);
```

Subtle vertical only. Never diagonal, never multi-hue, never a color gradient.
The palette has one hue family; a gradient that introduces a second is off
system.

Marketing may use the atmospheric wash freely. The app uses it sparingly,
typically on the Upload page and empty states.

---

## Radius

**2px. Everywhere.** Buttons, cards, inputs, pills, dialogs, dropzones.

`50%` for avatars only.

There is no radius scale, and that is the point. Documents have square corners.
The single exception exists because a square avatar reads as a broken image.

---

## Spacing and layout

8px grid. All values are multiples of 4 (half-step) or 8. Where the design
export uses an odd value (13px, 11px), round to the grid unless the odd value
is doing something a rounded one cannot.

### Named spacing

| Token | Value | Usage |
|---|---|---|
| `space-tight` | 16px | Label to heading, heading to body |
| `space-normal` | 32px | Body to content block, card internals |
| `space-loose` | 64px | Major blocks within a section |

### Section rhythm (marketing)

Measured: `104px 72px` at 1440, `52px 20px` at 390.

| Breakpoint | Vertical | Horizontal |
|---|---|---|
| base (390) | 52px | 20px |
| md (768) | 72px | 40px |
| lg (1024) | 88px | 56px |
| xl (1280+) | 104px | 72px |

The md and lg rows are **interpolated**, not measured. Only 390 and 1440 were
designed. Verify at 768 and 1024 during implementation.

No `min-h-screen` on any section. That was reversed in v1.1 for producing
irregular gaps on wide monitors, and the reversal stands.

### Containers

| Context | Max width |
|---|---|
| Marketing section inner | 1080px |
| Prose measure | 640px |
| Auth card | 420px |
| App content | Fluid, 40px gutters |

Prose never exceeds 640px regardless of viewport. Clause explanations are read
in full and long measures destroy that.

### App gutters

40px desktop, 20px tablet, 16px mobile. The rail is fixed width and outside
the gutter.

---

## Responsive strategy

Two reference viewports were designed: **390** and **1440**. Everything between
is interpolation, and the rules below exist so the interpolation is consistent
across screens rather than improvised per screen.

### Breakpoints

Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Design at 390 and
1440; treat `md` as the layout hinge.

### Rules

1. **Navigation.** Below `md`, the app rail becomes a bottom bar or a sheet,
   never a squeezed rail. The marketing nav collapses to a menu button.
2. **Tables become cards.** The Dashboard dossier is a table at `md` and above,
   a stacked card list below. Do not horizontally scroll a table on mobile.
3. **Two columns become one** at `md`. Settings, Contract, and Search all
   collapse in reading order: primary content first, secondary after.
4. **Type steps down one rung**, not proportionally. `display-hero` at 88px
   goes to 44px, `display-2` at 42px goes to 30px. Use `clamp()` between the
   two reference values.
5. **Gutters** 72 to 40 to 20 (marketing), 40 to 20 to 16 (app).
6. **Touch targets** are 44px minimum below `md`, including icon buttons that
   are 32px on desktop.
7. **Mono labels stay put.** They do not shrink below 10px. If a label does not
   fit, the layout is wrong, not the label.

### Designed mobile screens

Landing (all seven sections), Dashboard, Contract, Search, Settings, Upload
(including the analyzing state), Sign in, Error. All eight have measured mobile
designs. There are no gaps to improvise.

---

## Motion

Carried forward from v1.4 unchanged. It was correct and the redesign gives no
reason to revisit it.

### Easing

```
--ease-out-strong:    cubic-bezier(0.23, 1, 0.32, 1)
--ease-in-out-strong: cubic-bezier(0.77, 0, 0.175, 1)
--ease-drawer:        cubic-bezier(0.32, 0.72, 0, 1)
```

### Duration

| Interaction | Duration |
|---|---|
| Button press | 100 to 160ms |
| Hover | 150 to 200ms |
| Dropdown, popover | 150 to 250ms |
| Modal, drawer | 200 to 500ms |
| Focus ring | 150ms |

### Rules

- `ease-out-strong` for hover, press, and enter transitions
- `ease-in-out-strong` for on-screen movement and morphing
- Never `ease-in` on UI; it feels sluggish
- No mount animations, no scroll-reveal, no page-load choreography
- `prefers-reduced-motion` respected at the global CSS layer

The no-scroll-reveal rule holds in v2.0 despite the marketing register gaining
atmosphere. Gradients are static. Progressive reveal on a landing page is the
single most common way a considered design starts feeling like a template.

The one place motion is not optional is the **upload progress tracker**, where
stage transitions must be animated because they communicate that work is
happening. Use `ease-out-strong` at 200ms.

---

## Interaction states

Every interactive element defines all five: default, hover, active, focus,
disabled. A component missing one is incomplete.

### Primary button (inverted ink)

| State | Treatment |
|---|---|
| Default | `--btn-bg` / `--btn-fg` |
| Hover | 92% opacity |
| Active | 88% opacity, no transform |
| Focus | 2px `--edge` ring, 2px offset |
| Disabled | 40% opacity, `cursor: not-allowed` |

### Ghost button

| State | Treatment |
|---|---|
| Default | Transparent, 1px `--border`, `--foreground` |
| Hover | `--hi` fill, border to `--edge` |
| Active | `--field` fill |
| Focus | 2px `--edge` ring, 2px offset |
| Disabled | 40% opacity |

### Input

| State | Treatment |
|---|---|
| Default | `--field` fill, 1px `--border` |
| Hover | Border to `--edge` |
| Focus | Border `--edge`, 2px ring, no glow |
| Error | Border `--danger`, message in `--danger-ink` |
| Disabled | 50% opacity |

### Row and card (interactive)

| State | Treatment |
|---|---|
| Default | `--card`, 1px `--border` |
| Hover | `--hi` overlay, border to `--edge` |
| Active | `--field` |
| Focus | 2px `--edge` ring, inset |

**No transform on hover.** No lift, no scale, no translate. Elements change
color and border, never position. This is the single most consistent signal
that the interface is a document surface and not a card-based dashboard.

### Focus

Focus is always a 2px `--edge` ring at 2px offset, never a color, never a glow,
never removed. Keyboard focus must be visible on every interactive element
including custom controls.

---

## Landing page composition

Agreed architecture. No pricing section.

| Order | Section | Notes |
|---|---|---|
| 1 | Nav | Product, How it works, Engineering, Sign in |
| 2 | Hero | Shipped in Phase 9. Do not redesign without cause. |
| 3 | Specimen | "What you get back." Only place risk color appears in marketing. |
| 4 | How it works | Carries the trial and BYOK line |
| 5 | Trust | Trust strip |
| 6 | Engineering | "Under the hood." Owns the `#engineering` anchor. |
| 7 | Footer | |

The hero's "See how it's built" ghost CTA anchors to `#engineering`. That
anchor does not exist prior to Phase 10 and section 6 creates it.

### Copy constraints

**The "30 to 50% of clauses recognized from cache" figure is fabricated** and
must not appear. It was a design target, never measured. The truthful claim is
the mechanism: a semantic cache and forty market-standard clause templates are
checked before any model call.

The trial line is "Two free analyses · No card required" and must match what
the server actually enforces. If the limit changes, this copy changes in the
same commit.

---

## App chrome

### Layout

Fixed left rail, top bar, fluid content at 40px gutters. The rail is
collapsible; collapsed state persists.

Rail uses `--rail`, which recedes from `--background` in both themes. Rail
items are `label-lg` mono, uppercase, `--fg-3` inactive and `--foreground`
active. Active state is an `--edge` left border plus ink weight, never a fill,
never a color.

### Type in app chrome

- Page titles: `display-2` (42px), stepping to 30px below `md`
- Card titles: `title-md` (17px)
- Table headers: `label` mono, uppercase
- Body and explanations: `prose` (16px / 1.7 / 300)
- Metadata, IDs, timestamps: `data` mono (13px)

### Anti-patterns specific to app chrome

- Risk color anywhere in the rail, top bar, or buttons
- Shadows on static cards
- Serif accent in the app (rare to never)
- Icon-only controls without an accessible label
- More than one primary button visible at once

---

## Auth chrome

420px card, centered, on an atmospheric wash. Single column. Logo, heading in
`display-5`, form, alternate action.

Auth is the most conversion-sensitive surface in the product and the least
appropriate place for invention. Keep it plain.

- One primary action per screen
- Errors inline under the field, `--danger-ink`, never a toast
- Google OAuth button is a ghost button with the mark, never Google's brand blue
- No risk color, no serif accent

---

## Component directory

Reflects the Phase 10 reorganization. Every folder under `components/` is
either a **route name** or a **kind**. If you cannot name the route or the
kind, it does not get a folder.

```
components/
├── ui/          primitives, cta-button, logo, risk-pill,
│                status-badge, section-header
├── shell/       rail, rail-context, top-bar, top-bar-title,
│                account-menu, keyboard-shortcuts
├── site/        nav, footer, margin-rule
├── sections/    hero, specimen, process, provenance
├── system/      error-state, back-button, theme-provider
├── auth/        auth-card, auth-input, google-button,
│                login-form, signup-form
├── dashboard/   dossier
├── upload/      upload-dropzone, trial-meter, progress-tracker
├── contract/    contract-detail-view, clause-card, clause-list
├── search/      search-view
└── settings/    settings-view, api-keys-section
```

Tests are colocated in `__tests__/` beside the components they cover.

### Components with logic that must not regress

`use-contract-stream.ts`, `api-keys-section.tsx`, `upload-dropzone.tsx`,
`settings-view.tsx`, the dossier delete flow, and `api-client.ts`. These may be
restyled and restructured, but their behavior is covered by tests and backend
contracts. Changes to what they *do* are deliberate decisions, never side
effects of a layout change.

---

## Anti-patterns

### Retired in v2.0

- **Bond paper texture.** Removed for aesthetics and performance; two
  full-viewport `feTurbulence` layers stalled the renderer. Do not reintroduce.
- **Catalogue numbers** (`No. 001`). Mono labels carry the editorial voice now.
- **Colophon sign-offs** and `Vol. 1 / Issue 4` footer flourishes.
- **Serif in every H1.** Once per page, as an accent inside a line.
- **Space Grotesk** and **Gambetta**.

### Standing prohibitions

- Risk color outside pills, clause highlights, and risk stat numbers
- Radius above 2px (avatars excepted)
- Transform on hover
- Shadows on static cards
- Eye icons on password fields
- Inter, Roboto, or system font stacks as a primary face
- Purple, violet, or blue-to-pink gradients
- Hardcoded hex outside `globals.css`
- Hardcoded gradient stops that will not theme
- `--fg-4` on text a user must read
- Scroll-triggered reveal animations
- More than one primary button per view
- Fabricated metrics in marketing copy

---

## When extending

1. **Check whether a token exists.** Most new needs are an existing token used
   in a new place.
2. **If a new token is genuinely needed**, add it to both themes in
   `globals.css` and document it here in the same commit.
3. **Never alias.** If it maps to a shadcn name, use the shadcn name.
4. **Risk color is closed.** Adding a fourth risk level or using the scale in a
   new location is a design system change requiring an explicit decision here
   first.
5. **New component goes in a route folder or a kind folder.** If neither fits,
   the component is probably two components.
6. **Both themes, every time.** A component that only works in dark is
   unfinished.
7. **All five interaction states**, or the component is unfinished.

---

## Changelog

### v2.0 (July 2026, Phase 10)

Full visual revamp. Rewritten from measured values in the Claude Design export
rather than evolved from v1.4.

**Amendments to prior rules**

- **Shadows permitted.** v1.4 prohibited drop shadows outright. v2.0 defines
  `--shadow` and `--shadow-sm`, restricted to genuinely floating elements.
  Static cards still take no shadow.
- **Gradients permitted**, restricted to two token-based patterns.
- **Display face changed** from Space Grotesk to Instrument Sans.
- **Accent serif changed** from Gambetta to Instrument Serif Italic.

**Added**

- Two-register model, loose by intent
- Full two-theme token table with the three-layer architecture
- Risk scale restructured: theme-invariant hues, theme-specific ink, tints
- Separate `--danger` scale for destructive UI
- Responsive strategy from measured 390 and 1440 designs
- Component directory reflecting the Phase 10 reorganization

**Removed**

- Bond paper texture (already removed in code, now recorded)
- Editorial apparatus: catalogue numbers, colophons, volume markers
- Space Grotesk, Gambetta

**Unchanged from v1.4**

- Motion: easing curves, durations, no-scroll-reveal
- 2px radius
- 8px spacing grid
- No `min-h-screen` on sections
- Risk color scoping (restated more strictly)

### v1.4 and earlier

Bond paper editorial system, shipped Phase 4 and refined through v1.4. Dark
editorial with warm ivory and charcoal, paper texture, Space Grotesk display,
Gambetta serif accent, shadows prohibited.

---

## Open items

Tracked here so they are not lost between sessions.

- **Display tracking needs a visual pass.** Values in Typography were measured
  against Space Grotesk. Tune on the hero, propagate, record final values.
- **Breakpoint interpolation at 768 and 1024 is unverified.** Only 390 and 1440
  were designed.
- **Hydration mismatch in `AppearanceSection`** (`settings-view.tsx` theme
  radiogroup): server renders `aria-checked="false"`, client corrects. Needs a
  `mounted` guard. Phase 10 touches this component.
- **`react-hooks/set-state-in-effect`** still fires on `SecuritySection` in
  `settings-view.tsx`. `api-keys-section.tsx` was fixed with an inline async
  loader plus cancellation guard; apply the same pattern.