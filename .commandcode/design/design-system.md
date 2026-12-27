# Midubot · Consola de moderación — Design System

**Register:** Product. Internal moderation console for the midudev Discord server, built for daily operator use: scanning stored images, reviewing AI moderation cases, auditing actions, inspecting the shared Turso database and reading server configuration.

## Direction

**Operator ledger on warm paper.** A warm bone canvas carries dense rows of real moderation data. An ink-black navigation rail anchors the shell, echoing the black frame and white field of the Midubot banner. The pixel flame from the banner becomes the brand mark and the single ember accent. Data is the decoration: hairline rules, mono IDs, tabular numerals, status stamps. Surfaces are border-led and flat; nothing floats.

**Anti-references**

- No purple-to-blue gradients, glassmorphism, neon glows, or heavy drop shadows.
- No rounded hero cards, nested cards, floating stat cards, feature-tile grids, or pill-shaped controls.
- No Inter, Roboto, Plus Jakarta Sans, DM Sans, or Space Grotesk. System sans plus system mono only.
- No emoji in UI copy, no exclamation points, no filler marketing copy, no decorative uppercase eyebrow above headings.
- No dark-terminal cliché, no theme toggle, no mechanically inverted dark mode.

## Color System

**Strategy:** Whisper. Warm neutrals carry the canvas; one ember accent marks the flame, active navigation squares, focus, and the dominant duplicate-image series in charts. Semantic tones appear only on stamps, notices, and badges, always paired with a text label and a square marker so color is never the only signal.

**Theme:** One authored light theme (`html` has no theme class, no `.dark` override, no switch). The sidebar is a scoped ink surface using `bg-ink` and `surface-ink`; it is the single dark mass of the layout, not a dark mode.

**Implementation:** `packages/ui/src/styles/globals.css` `@theme` block. Components consume Tailwind utilities generated from those tokens (`bg-background`, `text-muted-foreground`, `border-border-strong`, …) or the matching `var(--color-*)` custom properties. No hex literals exist in application code.

### Palette (OKLCH canonical + hex)

| Token | OKLCH | Hex | Role |
| --- | --- | --- | --- |
| `--color-background` | `oklch(0.985 0.006 85)` | `#fcfaf6` | Warm paper canvas |
| `--color-surface` | `oklch(0.965 0.008 85)` | `#f6f3ed` | Recessed panels, table hover, empty states |
| `--color-surface-strong` | `oklch(0.94 0.01 82)` | `#eeebe4` | Strong recess, skeletons, ghost-button hover |
| `--color-foreground` | `oklch(0.18 0.012 55)` | `#16100d` | Primary ink text, ink bars, active stamps |
| `--color-muted-foreground` | `oklch(0.44 0.014 60)` | `#59514b` | Supporting text, placeholders, table meta |
| `--color-border` | `oklch(0.86 0.012 75)` | `#d6d0c9` | Dividers, table rules, quiet frames |
| `--color-border-strong` | `oklch(0.62 0.012 70)` | `#8b857f` | Input and control boundaries, menus, dialogs |
| `--color-primary` | `oklch(0.18 0.012 55)` | `#16100d` | Primary actions, selected segments |
| `--color-primary-hover` | `oklch(0.27 0.012 55)` | `#2b2521` | Primary action hover |
| `--color-primary-foreground` | `oklch(0.985 0.006 85)` | `#fcfaf6` | Text on primary actions |
| `--color-accent` | `oklch(0.58 0.18 45)` | `#cb4b00` | Ember: brand flame, chart series, active nav square |
| `--color-accent-strong` | `oklch(0.48 0.16 40)` | `#a33000` | Accent text, links, badge text |
| `--color-accent-soft` | `oklch(0.94 0.04 70)` | `#fde7cf` | Flame badge tint, selection |
| `--color-ink` | `oklch(0.16 0.01 55)` | `#110c09` | Navigation rail, toasts, tooltips |
| `--color-ink-raised` | `oklch(0.23 0.012 55)` | `#221c18` | Active and hovered nav items |
| `--color-ink-border` | `oklch(0.3 0.012 55)` | `#332c28` | Rules inside the ink rail |
| `--color-ink-foreground` | `oklch(0.95 0.006 85)` | `#f0eeea` | Text on ink |
| `--color-ink-muted` | `oklch(0.78 0.01 80)` | `#bbb7b0` | Secondary text on ink |
| `--color-danger` | `oklch(0.47 0.2 27)` | `#b00008` | Destructive text, malicious/blocked stamps |
| `--color-danger-soft` | `oklch(0.95 0.03 25)` | `#ffe7e4` | Error notices, destructive hover |
| `--color-success` | `oklch(0.42 0.13 155)` | `#00602a` | Confirmed stamps, enabled states |
| `--color-success-soft` | `oklch(0.95 0.035 155)` | `#ddf6e4` | Success stamp tint |
| `--color-warning` | `oklch(0.45 0.13 70)` | `#814400` | Self-promotion stamps, pending prompts |
| `--color-warning-soft` | `oklch(0.95 0.04 80)` | `#fdecd1` | Warning stamp tint |
| `--color-info` | `oklch(0.44 0.12 250)` | `#085491` | Corrected stamps, newcomer-link series |
| `--color-info-soft` | `oklch(0.95 0.03 250)` | `#e0f1ff` | Info stamp tint |
| `--color-focus-ring` | `oklch(0.48 0.16 40)` | `#a33000` | Focus outline on paper |
| `--color-focus-ring-on-ink` | `oklch(0.7 0.16 55)` | `#e87f25` | Focus outline inside `.surface-ink` |
| `--color-overlay` | `oklch(0.12 0.01 55 / 0.55)` | `#0805038c` | Dialog and drawer backdrop |

### Contrast contract

Measured with `check.mjs --pair` using the final OKLCH token values (the script reads stylesheets, not TSX class names, so component pairs were measured directly):

- `foreground` on `background`: 18.04:1 · APCA Lc 102.
- `muted-foreground` on `background`: 7.46:1 (Lc 84); on `surface`: 7.04:1 (Lc 80).
- `accent-strong` on `background`: 6.73:1 (Lc 80); on `surface`: 6.35:1 (Lc 76); on `accent-soft`: 5.87:1 (Lc 71).
- Semantic text on its soft tint: danger 6.27:1, success 6.76:1, warning 6.57:1, info 6.71:1 (all Lc ≥ 72).
- `primary-foreground` on `primary`: 18.04:1; on `primary-hover`: 14.47:1.
- `ink-muted` on `ink`: 9.70:1 (Lc 63); `ink-foreground` on `ink-raised`: 14.63:1 (Lc 95).
- `border-strong` on `background`: 3.49:1 (passes the 3:1 UI boundary floor).
- Focus ring on paper: 6.73:1; on ink: 6.93:1.
- `accent` on `background`: 4.41:1 — used only for non-text marks (chart bars, flame fill, nav square), above the 3:1 graphic floor.

## Typography

**Families**

- `--font-sans`: `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif`.
- `--font-mono`: `ui-monospace, "SFMono-Regular", "Cascadia Code", "JetBrains Mono", Menlo, Consolas, "Liberation Mono", monospace`.

No webfont requests; the system stack is the voice for product UI, and mono carries every ID, timestamp, count, hash and machine label.

**Scale** (`@theme` `--text-*` tokens, emitted as Tailwind utilities and CSS custom properties)

| Utility | Token | Size | Line-height | Use |
| --- | --- | --- | --- | --- |
| `text-micro` | `--text-micro` | 0.6875rem / 11px | 1.4545 | Stamps, column headers, metadata, IDs |
| `text-meta` | `--text-meta` | 0.75rem / 12px | 1.5 | Table cells, buttons, descriptions |
| `text-body` | `--text-body` | 0.875rem / 14px | 1.5 | Default body, empty/error titles |
| `text-lead` | `--text-lead` | 1rem / 16px | 1.5 | Login supporting copy, large buttons |
| `text-heading` | `--text-heading` | 1.125rem / 18px | 1.35 | Section headings, dialog titles |
| `text-title` | `--text-title` | 1.75rem / 28px | 1.15 | Page titles, login headline |
| `text-metric` | `--text-metric` | 2rem / 32px | 1 | Overview summary strip |

**Weights:** 400 body (`font-normal`), 500 labels/buttons (`font-medium`), 600 headings and metrics (`font-semibold`). No weights below 400.

**Tracking:** `--tracking-label` → `tracking-label` (0.06em) on caps stamps and uppercase micro labels; `--tracking-nav` → `tracking-nav` (0.08em) on uppercase column headers and nav groups; built-in `tracking-tight` on titles, headings and metrics.

**Rules:** tabular numerals (`tabular-nums`) on every count, confidence, latency and metric; `translate="no"` on brand names, Discord IDs, hashes and model names; headings use `text-balance`, descriptions use `text-pretty` and cap at `max-w-[64ch]`; long message content wraps inside `whitespace-pre-wrap` blocks with `overscroll-contain`; light-on-ink text is raised to L 0.78 (`ink-muted`) with the same 1.5 line-height.

## Spacing Scale

**Base unit:** `--spacing: 0.25rem` (4px). Every margin, padding and gap is an integer multiple of the 4px unit; fractional 2px/6px/10px classes were removed. Macro rhythm uses the 1 / 4 / 9 pattern:

- **1 unit — 4px** (`gap-1`, `mt-1`): inline icon gaps, micro separation.
- **4 units — 16px** (`p-4`, `gap-4`, `py-4`): component padding and summary-strip cells.
- **9 units — 36px** (`gap-9`, `lg:py-9`): section breaks, major grid gutters, page padding on desktop.

Other steps in active use: `2` (8px), `3` (12px), `6` (24px), `14` (56px topbar). Shared chrome: 224px sidebar, 56px sticky topbar, `max-w-[1440px]` content column.

## Component Tokens

- **Radius:** `--radius-control: 0px` → `rounded-control` on buttons, inputs, textareas, selects, badges, menu popups, dialogs and tiles. No other radius utility exists in the product. Physical language is square and pixel-edged, matching the banner.
- **Edges:** border-led, never shadow-led. `border-border` for dividers/table rows/quiet frames; `border-border-strong` for inputs, menus, dialog frames and control outlines; `border-ink-border` inside the sidebar; `border-accent/40`, `border-danger/40`, etc. only on semantic stamps.
- **Elevation:** none. Popovers, dialogs, the mobile drawer and toasts separate from the page through the `--color-overlay` backdrop, solid surfaces and strong borders. No box-shadow tokens or utilities are used.
- **Focus ring:** global `:focus-visible` outline — `2px solid var(--focus-ring)` with `2px` offset; `--focus-ring` defaults to `--color-focus-ring` and is overridden to `--color-focus-ring-on-ink` inside `.surface-ink`. Inputs also flip their border to `foreground` when focused.
- **Badges / status stamps:** `font-mono text-micro` uppercase with `tracking-label`, `rounded-control`, a 6px square marker (`bg-current`) and one of seven tones: neutral, ink, flame, danger, success, warning, info. Text always names the state.
- **Tables:** bottom-row rules only (`border-b border-border`), uppercase mono column headers, row hover at `bg-surface`, horizontal scroll inside `TableScroll` at a 720–920px minimum width.
- **Skeletons:** `bg-surface-strong` with `animate-pulse`; loading regions announce via an `<output>` status element while the visual skeleton is `aria-hidden`.

## Button System

Defined in `packages/ui/src/components/button.tsx` (`buttonVariants`). All variants: `rounded-control`, `border border-transparent`, `text-meta font-medium`, `gap-2`, `transition` on colors/transform, 150ms `ease-snappy`, `active:translate-y-px`, disabled `opacity-50`.

| Variant | Rest | Hover |
| --- | --- | --- |
| `default` | `bg-primary text-primary-foreground` | `bg-primary-hover` |
| `outline` | `border-border-strong bg-background text-foreground` | `bg-surface` |
| `ghost` | transparent `text-foreground` | `bg-surface-strong` |
| `destructive` | `text-danger` | `bg-danger-soft` |
| `link` | `text-accent-strong underline-offset-4` | underline |

Sizes: `sm` h-8 px-2; `default` h-9 px-3 (pointer-coarse min-h-11); `lg` h-11 px-4 text-body; `icon` size-9 (pointer-coarse size-11); `icon-sm` size-8. Real `<button>` for actions; Base UI primitives handle menu/dialog keyboard models.

## Motion

- **Easing:** `--ease-snappy: cubic-bezier(0.23, 1, 0.32, 1)` → `ease-snappy`. No bounce or elastic curves.
- **Durations:** 150ms for hover, press, menus and tooltips; 200ms for dialogs, the mobile drawer and backdrop. Tailwind built-in `duration-150` / `duration-200` utilities; exits share the same budget.
- **Properties:** background/border/color transitions, `transform`, `opacity` and `scale` only. Dialog popups settle from `scale 0.97 / opacity 0`; the mobile drawer slides from `translateX(-100%)`; no layout-property animation, no scroll reveals, no parallax.
- **Loading and reduced motion:** `animate-spin` on loaders, `animate-pulse` on skeletons. `globals.css` overrides all durations to `0.01ms` and disables smooth scrolling under `prefers-reduced-motion: reduce`, preserving spinners and state feedback.
