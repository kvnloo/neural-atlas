# Neural Atlas — Design System

One structural surface per view, hairlines instead of boxes, colour only to encode meaning.
Tokens live in `src/style.css` (`:root` base palette) and `src/fleet/fleet.css` (`:root` aliases and motion).

## Colour

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#070a11` | Obsidian page and canvas background |
| `--surface-1` | `#0d1421` | The single structural surface (sheet, timeline shell) |
| `--surface-2` | `#121b2b` | Raised element inside a surface (cards, chips) |
| `--line-hairline` | `rgba(56,74,102,.34)` | 1 px dividers |
| `--line-active` | `rgba(91,233,214,.55)` | Focus, active tab underline, cursor |
| `--ink` | `#f0f5ff` | Primary text |
| `--sub` | `#bac5d8` | Secondary text |
| `--mute` | `#939fb3` | Tertiary text, still ≥ 4.5:1 on `--bg` and `--surface-1` |

Domain accents: Math `--violet`, Physics `--sky`, Architecture `--gold`, SLMs `--teal`.
Mixer accents (attention / MoE / SSM / conv / norm) are defined per graph in `graphs.js` and never used for plain text below 4.5:1.

**Contrast.** Body text ≥ 4.5:1; large text (≥ 24 px, or ≥ 18.66 px bold) and non-text UI ≥ 3:1. `tests/e2e/army/sweep-audit.mjs` computes the ratio from computed colours composited over the real backdrop and fails the sweep below the threshold.

## Type

- Display and UI: `--sans` (Instrument Sans, then Inter, then system-ui). Display numerals use `font-variant-numeric: tabular-nums` (`--tabular`) so years, counts and clocks do not jitter.
- Data: `--mono` (IBM Plex Mono via the bundled `Plex` face, then ui-monospace).
- Readable minima: 12 px for metadata, 13 px for body, 14 px for controls on touch. Nothing below 11 px.
- Titles clamp to two lines; credits and chips clamp to one line with ellipsis and a `title`.

## Motion

- Easing: `--ease-atlas` for movement, `--spring-atlas` for press and pop.
- Animate **only** `transform` and `opacity`. Never animate width, height, top, left or margin; the timeline shell and head have no entry transform, so rects stay fixed (target 0 px, tolerance 0.5 px).
- `prefers-reduced-motion: reduce` collapses every animation and transition to 0.01 ms.
- The mobile tape glides with `transition: transform .28s var(--ease-atlas)` and drops the transition while dragging.

## Layout

- **One structural surface** per view. Inside it use hairlines and spacing, not nested boxed cards.
- **Containment.** Scrolling or animated regions use `contain: layout paint` (`.timeline-overlay`, `.tl-shell`, `.tl-stage`).
- **Fixed budgets.** The timeline is `position: fixed; inset: 0; height: 100dvh; overflow: hidden` with `grid-template-rows: auto minmax(0, 1fr) auto`: a 48 px header row, a card that scrolls internally only on tiny screens, and a fixed bottom rail. Header, rail and overlay heights never change while scrubbing.
- **Safe thumb zone.** The timeline rail and Prev / Next, plus the model picker's Sort / RAM / Architecture Tag filters, Research Timeline CTA, and mobile Close button, sit docked at the bottom with `env(safe-area-inset-bottom)` padding.
- **Focus isolation (Model Picker).** Opening `#popover.is-models` displays a full-screen frosted dark blur backdrop (`#popover-backdrop`, `z-index: 38`), hides competing page chrome (`.navbar`, `.stage-top`, `.stage-foot`, `#sheet`) while leaving the 3D scene softly blurred behind the scrim, marks `#app` `inert` + `aria-hidden="true"`, and traps keyboard focus inside the `role="dialog" aria-modal="true"` picker (`z-index: 40`). Centered spotlight modal at ≥ 900 px; bottom-anchored swipe-to-dismiss focus sheet at ≤ 899 px.
- **Mobile header stability.** `.brand` stays single-line (`white-space: nowrap; flex-shrink: 0`) on narrow viewports so `Neural Atlas` never wraps onto two lines beside the visitor pill and tool icons.
- **Targets.** Every control has a 44 × 44 px hit area (`--hit`). Visually smaller icon buttons (`button.square`, `.deck-snap-btn`) expand their hit area with a centred `::after` under `(pointer: coarse), (max-width: 899px)`; layout is unchanged.
- **Active rails** (`.tl-rail`, scrubbers) use `touch-action: none` so a horizontal drag is never taken by the browser.

## Timeline (`#timeline-overlay`)

- Header: five underline tabs (All, Math, Physics, Arch, SLMs) in one row, plus Close. Active tab has a 2 px domain-colour underline.
- Card: fixed-slot hero year (once), domain pip, major diamond, title, one-line credit, hairline equation, 2–3 line summary, bounded parent / child chips, one **Inspect … 3D ↗**, optional verified **Paper ↗** link, and **Link**.
- Rail ≥ 900 px: panoramic SVG Bézier arcs, major diamonds, minor ticks, cursor, drag / wheel / keys.
- Rail < 900 px: masked 2520 px tape moved with `translate3d`; arcs and ticks use evenly spaced display positions (≥ 50 px apart across 44 milestones); fixed centre reticle; a left drag advances time and a right drag reverses it; a tap glides; Prev / Next; `stickyTimelineSnap` runs in display space and reports the authored `visualPos`. Soft minor snaps pulse lightly, major snaps pulse gold with a boundary haptic on entry.
- Fits 390 × 844 with no scrollbar and no clipping.

## Pareto Frontier, Solar Scale & Closed-Weight Honesty

- **Pareto Frontier (`#pareto-card`)** sits inside the existing `#network` **Leaderboard** tab (`#pareto/cost`, `#pareto/joule`, `#pareto/ram`). Zero new top-level tabs or pages. Log-scale X-axis, hairline grid, glowing upper-left frontier step, clickable diamond/circle nodes synced to `#network`, and a live readout bar naming each point's exact benchmark suite, cost/power basis, and provenance (`measured`, `independent`, `self-reported`, `public API`, `estimated`).
- **Solar-System Scale (`#solar-scale-btn`)** is a single quiet obsidian-glass pill inside `#network` (`#network?scale=solar`). Volumetric procedural planets scale logarithmically by memory/parameter footprint via cached `graph.extras` resources (0 external textures, 0 offline network requests).
- **Closed-Weight References** (`gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-neon`) always render with explicit `CLOSED-WEIGHT · ESTIMATED SCALE` provenance, opaque macro stage envelopes, and public API pricing/benchmarks only — never fabricated weights, layer counts, or hidden dimensions.

## Text rules

See `docs/COMPONENT_MAP.md` for the single-placement rules: identity only in `#model-title` and Try & Repo; tips, deck and labels carry only local facts.

## Verification

`npm run test:army` drives real Chrome (Playwright `channel: 'chrome'`, no bundled fallback) at 1440 × 900, 768 × 1024 and 390 × 844 against the built `index.html`. It checks contrast, clipped text, horizontal overflow, nonblank screenshots, fixed head / rail / year / title Y and overlay height during motion, tick-label overlap, global repetition in tips and deck, and exercises every visible control. See `tests/e2e/army/README.md`.
