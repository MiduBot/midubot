# Midubot · Consola de moderación — Design System

**Register:** Product. Private, Spanish-language moderation console for the midudev Discord community. The interface is an operator instrument built for daily moderation shifts: triage AI cases, follow activity, audit images and explore shared tables.

## Direction

**Ink and ember bento.** A near-black ink canvas carries matte slate tiles that tell one operational story through unequal Bento panels. One ember accent marks the pending count, primary action, brand flame and active navigation. Depth is border-led; data is the decoration. Surfaces are calm, dense and scan-first.

**Anti-references**

- No old visual identity: Onest, lavender/apricot palette, `guardia.png`, perforated-card CSS, old custom primitives, theme switcher.
- No purple/blue gradients, glassmorphism, neon glows, heavy drop shadows, floating stat cards.
- No nested cards, uniform icon-tile feature grids, pill-shaped controls as house style.
- No dark-terminal cliché; monospace belongs to IDs, hashes, JSON and technical data.
- No emoji in UI copy, exclamation points, filler marketing copy, decorative uppercase eyebrows or English UI copy.

## Color System

**Strategy:** Whisper accent. Ink neutrals carry 60% of the surface, slate tiles 30%, and the ember signal appears on roughly 10% of the UI: pending count, primary buttons, focus-adjacent marks, active nav icon, chart series and brand flame.

**Theme:** One authored dark theme. `<html lang="es" className="dark" data-theme="dark">`. No light variant or theme toggle.

**Implementation:** HeroUI v3 semantic tokens overridden in `packages/ui/src/styles/globals.css`. Components consume Tailwind utilities generated from `@theme inline` (`bg-surface`, `text-muted`, `border-border`, `bg-hero`, …) or the matching `var(--token)` custom properties. No raw hex values in application components.

### Palette (OKLCH + hex)

| Token | OKLCH | Hex | Role |
| --- | --- | --- | --- |
| `--background` | `oklch(15.93% 0.0066 270.98)` | `#0c0d10` | Page canvas |
| `--sidebar` | `oklch(17.84% 0.0084 274.41)` | `#101115` | Navigation rail |
| `--sidebar-border` | `oklch(25.81% 0.0132 279.01)` | `#22232a` | Rail edge and footer divider |
| `--surface` | `oklch(20.14% 0.0101 276.52)` | `#15161b` | Bento tiles, cards |
| `--surface-secondary` | `oklch(22.32% 0.0098 276.61)` | `#1a1b20` | Inset panels, disclosure body, empty states |
| `--surface-tertiary` | `oklch(24.4% 0.0118 270.9)` | `#1e2026` | Raised/default chips and active navigation |
| `--overlay` | `oklch(21.02% 0.01 276.56)` | `#17181d` | Menus, popovers, dialogs, tooltips |
| `--hero` | `oklch(19.94% 0.0088 59.12)` | `#191512` | Warm pending-cases hero tile |
| `--hero-border` | `oklch(30.53% 0.0238 53.18)` | `#392c24` | Hero tile frame |
| `--hero-raised` | `oklch(23.08% 0.0109 60.9)` | `#211c18` | Hero source rows |
| `--hero-raised-border` | `oklch(28.99% 0.0194 56.84)` | `#332922` | Hero source row frame |
| `--hero-raised-hover` | `oklch(25.94% 0.0153 53.86)` | `#2a221d` | Hero source row hover |
| `--border` | `oklch(27.46% 0.013 279.07)` | `#26272e` | Quiet frames, tile borders |
| `--separator` | `oklch(26.23% 0.0131 279.02)` | `#23242b` | Dividers, accordion rules |
| `--control-border` | `oklch(35.78% 0.0158 275.65)` | `#3a3c45` | Outline controls and overlay edges |
| `--foreground` | `oklch(96.1% 0.0083 91.48)` | `#f4f2ec` | Primary ink text |
| `--default-foreground` | `oklch(91.65% 0.0128 86.83)` | `#e7e3da` | Body text on dark surfaces |
| `--muted` | `oklch(68.58% 0.0103 93.62)` | `#9c9a93` | Supporting text, metadata, labels |
| `--accent` | `oklch(72.58% 0.1782 43.19)` | `#ff7a3d` | Ember: pending count, primary actions, flame, active icon |
| `--accent-hover` | `oklch(76.44% 0.1494 45.48)` | `#ff915c` | Primary hover |
| `--accent-foreground` | `oklch(16.96% 0.0322 53.56)` | `#1a0b03` | Text on ember |
| `--accent-soft-foreground` | `oklch(79.18% 0.1309 47.93)` | `#ffa06e` | Accent chips, links on dark, source icons |
| `--link` | `oklch(78.8% 0.1336 47.82)` | `#ff9e6b` | Text links |
| `--focus` | `oklch(96.1% 0.0083 91.48)` | `#f4f2ec` | Focus ring |
| `--success` | `oklch(73.83% 0.1416 159.47)` | `#46c58a` | Healthy status, newcomer series |
| `--success-foreground` | `oklch(20.12% 0.0264 159.49)` | `#0b1a12` | Text on solid success |
| `--success-soft-foreground` | `oklch(82.53% 0.1319 159.93)` | `#6fe0a8` | Success chips and confirmations |
| `--warning` | `oklch(80.9% 0.1379 85.2)` | `#e9b949` | Pending prompts, puff series |
| `--warning-foreground` | `oklch(22.48% 0.0379 84.03)` | `#241a05` | Text on solid warning |
| `--warning-soft-foreground` | `oklch(84.88% 0.1216 86.63)` | `#f0c86a` | Warning chips and pending actions |
| `--danger` | `oklch(69.59% 0.1645 22.29)` | `#f26d6d` | Errors, malicious stamps, line filter |
| `--danger-foreground` | `oklch(18.4% 0.0482 23.07)` | `#240808` | Text on solid danger |
| `--danger-soft-foreground` | `oklch(77.03% 0.1356 20.68)` | `#ff8f8f` | Danger chips and alerts |
| `--chart-report` | `oklch(81.84% 0.0191 86.16)` | `#c9c3b6` | Community-report series |

Soft tokens derive from their base tone: `--accent-soft`, `--success-soft`, `--warning-soft` and `--danger-soft` use `color-mix(in oklab, <tone> 16%, transparent)`; their hover variants use `22%`. `--default-soft` uses `color-mix(in oklab, var(--default) 80%, transparent)`.

Custom tokens added alongside HeroUI: `--sidebar`, `--sidebar-border`, `--hero`, `--hero-border`, `--hero-raised`, `--hero-raised-border`, `--hero-raised-hover`, `--control-border`, and chart series `--chart-image`, `--chart-newcomer`, `--chart-puff`, `--chart-report`, `--chart-cooldown`, `--chart-line` (each also available as a Tailwind color utility through `@theme inline`).

### Contrast contract

Measured on the rendered token values:

- `foreground` on `background`: 17.36:1; on `surface`: 16.14:1.
- `default-foreground` on `surface`: 14.11:1.
- `muted` on `surface`: 6.41:1; on `sidebar`: 6.70:1; on `overlay`: 6.29:1.
- `accent` on `background`: >7:1; `accent` on `hero`: 7.00:1.
- `accent-foreground` on `accent`: 7.41:1.
- Soft-chip pairs: accent 7.11:1, success 7.98:1, warning 7.62:1, danger 6.60:1.
- `link` on `surface`: 8.91:1; `focus` ring on `surface`: 16.14:1.
- Status marks: success 8.27:1, warning 9.89:1, danger 6.18:1 on `surface`.

## Typography

**Families**

- `--font-sans`: `"Inter", ui-sans-serif, system-ui, sans-serif, …` loaded via `@fontsource/inter` (400, 500, 600, 700).
- `--font-mono`: `"Geist Mono", ui-monospace, "SFMono-Regular", …` loaded via `@fontsource/geist-mono` (400, 500).

Both are declared in `packages/ui/src/styles/globals.css` `@theme inline`. Mono carries Discord IDs, hashes, JSON, timestamps and technical labels; everything else uses Inter.

**Scale** (Tailwind v4 default theme tokens; real utilities)

| Utility | Size / line-height | Use |
| --- | --- | --- |
| `text-xs` | 0.75rem / 1rem (12/16) | Metadata, tile labels, chart legend, chips |
| `text-sm` | 0.875rem / 1.25rem (14/20) | Body copy, case content, links, chart summary |
| `text-base` | 1rem / 1.5rem (16/24) | Tile headings (`font-semibold tracking-tight`) |
| `text-2xl` | 1.5rem / 2rem (24/32) | Hero source counts |
| `text-3xl` | 1.875rem / 2.25rem (30/36) | Page title “Resumen” |
| `text-5xl` | 3rem / 1 (48/48) | Metric tile values |
| `text-7xl` | 4.5rem / 1 (72/72) | Mobile pending count |
| `text-9xl` | 8rem / 1 (128/128) | Desktop pending count (`lg:text-9xl`) |

**Rules:** headings and metrics use `tracking-tight`; the hero count uses `tracking-tighter`. Every count, confidence, timestamp and metric uses `tabular-nums`. `translate="no"` on brand names, Discord IDs, hashes and model names. `text-pretty` for hints and empty-state descriptions.

**Not yet tokenized:** Recharts axis tick size (`11px`) and chart canvas heights (`196px` mobile / `208px` desktop) are component props in `apps/web/src/components/activity-chart.tsx`.

## Spacing Scale

**Base unit:** `--spacing: 0.25rem` (4px), from Tailwind v4. Every margin, padding and gap is a multiple of 4px.

- `gap-1` / `p-1` — 4px inline icon gaps
- `gap-2` — 8px compact label groups
- `gap-3` / `px-3` — 12px chips and dense rows
- `gap-4` / `p-4` — 16px Bento grid gutter, tile inner padding for accordion panels
- `p-5` — 20px mobile tile padding
- `gap-6` / `p-6` — 24px desktop tile padding and major gaps
- `px-8` — 32px desktop page gutter (`lg:px-8`)
- `h-14` — 56px sticky topbar
- `w-64` — 256px sidebar
- `max-w-7xl` — 1280px content cap

Bento grid uses `grid gap-4 lg:grid-cols-12`: hero spans 5 columns, chart and bot strip span 7; cases span 7, recent spans 5; metric tiles span 2 / 3 / 4 / 3. On mobile everything stacks in DOM order.

## Component Tokens

- **Radius:** `--radius: 0.5rem` feeds HeroUI’s scale: `--radius-md` 6px (chips), `--radius-lg` 8px (buttons, inputs, source rows, links), `--radius-xl` 12px (Bento tiles, cards, alerts, popovers, dialogs, surface accordions). Dots, avatars and progress bars use `rounded-full`. Global overrides in `packages/ui/src/styles/globals.css` map `.button`, `.chip`, `.card`, `.alert`, `.popover`, `.modal`, `.alert-dialog`, `.toast`, `.dropdown__popover`, `.select__popover`.
- **Edges:** border-led. `border-border` for tiles and dividers; `border-control-border` for outline buttons, menus and popovers; `border-hero-border` / `border-hero-raised-border` inside the pending hero.
- **Depth:** `--surface-shadow: 0 0 0 1px var(--border)`, `--overlay-shadow: 0 0 0 1px var(--control-border)`, `--field-shadow: 0 0 0 1px var(--control-border)`. No blur shadows.
- **Focus ring:** 2px `var(--focus)` (#f4f2ec) with 2px offset (`focus-visible:ring-2 ring-focus ring-offset-2`; HeroUI `status-focused`). Never `outline: none` without a replacement.
- **Chips / status:** `variant="soft"` tinted backgrounds with tone soft-foreground text, rounded-md, 12px type; always paired with a text label.
- **Empty states:** 12px rounded panel, `border-dashed border-border`, `bg-background-secondary`, centered primary + muted copy.
- **Skeletons:** HeroUI `Skeleton` tiles mirror the Bento layout; loading region announces via `sr-only` `<output>` and `aria-busy="true"`.
- **Progress:** 6px (`h-1.5`) track `bg-border`, fill `bg-accent`, rounded-full, marked `aria-hidden` because the visible hint carries the exact count.

## Button System

HeroUI v3 `Button` / `buttonVariants`, with the global 8px radius and border-led states:

| Variant | Rest | Hover / pressed |
| --- | --- | --- |
| `primary` | `bg-accent text-accent-foreground` | `--accent-hover`; pressed scale 0.97 |
| `outline` | transparent/surface, `border-control-border text-foreground` | `--default` wash |
| `ghost` | transparent, `text-foreground` / `text-muted` in nav | `--default` wash |
| `secondary` | `bg-default text-default-foreground` | `--default-hover` (active nav uses `text-foreground`) |
| `danger` | `bg-danger text-danger-foreground` | `--danger-hover` |
| `danger-soft` | `bg-danger-soft text-danger-soft-foreground` | `--danger-soft-hover` |
| Link-style | `text-link hover:text-foreground` | underline-free, chevron included |

Sizes follow HeroUI: `sm` 32–36px, `md` 36–40px, `lg` 40–44px (mobile/desktop); the Resumen CTA is 44px (`h-11`) with `px-5`, `text-sm`, `font-semibold`. Icon-only buttons keep a minimum 32px visual target. `disabled` uses `--disabled-opacity: 0.5` and `cursor: not-allowed`.

## Motion

- **Easing:** HeroUI `--ease-smooth` for transforms, `--ease-out` / `--ease-out-quad` for colors and disclosure panels.
- **Durations:** 100ms color feedback, 150ms hover/focus/menus, 200ms accordion panels, 250ms button transform. Exits match or run shorter.
- **Properties:** background-color, border-color, color, transform, opacity, and accordion panel height only.
- **Motion personality:** restrained product motion. Chart bars are static (`isAnimationActive: false`); skeletons pulse/shimmer; spinners use `animate-spin`. No bounce, parallax, scroll reveals or looping decoration.
- **Reduced motion:** global `@media (prefers-reduced-motion: reduce)` in `packages/ui/src/styles/globals.css` reduces animation/transition durations to `0.01ms`, sets iteration count to `1`, and disables smooth scrolling.
