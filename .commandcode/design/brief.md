# Midubot — Design Brief

## Register

Product. Private, Spanish-language moderation console for the midudev Discord community. The interface is an operator instrument: dense, fast, read-only, built for repeated use during active moderation turns and incidents. It is not a marketing or brand surface.

## Users and context

- Spanish-speaking moderators and administrators of the midudev Discord server.
- Open the console in parallel with Discord during spam, self-promotion or duplicate-image attacks to triage AI cases, follow recent activity and check live bot health.
- Private access through Better Auth email/password with no public signup; the guild selector is scoped to `741237973663612969`.
- Every visible string is in Spanish with `lang="es"`; IDs, hashes, model names and the `midubot` name keep `translate="no"`.

## Product purpose

Centralize supervision and audit of Midubot, the community moderation bot. Success means a moderator opens the console, immediately sees pending AI cases and operational signals, inspects forensic evidence (messages, IDs, image fingerprints, database rows) and verifies the bot is healthy without friction.

The console is read-only: server configuration and moderation actions happen through Discord commands. The web app reflects real data served by `@midubot/api` over oRPC from the shared Turso database; never invent write actions, settings mutations or sample capabilities.

## Composition lanes

Each screen gets one dominant work pattern; do not collapse screens into a centered hero, uniform card grid or pill-control layout.

- `/` Resumen — **Monitor**: pending triage first, bot status, 14-day activity, recent actions, open cases and key metrics.
- `/cases` Casos IA — **Compare / triage**: filter by source (`ai-mod`, `job-guard`) and status, URL-synced search, pagination, forensic detail dialog.
- `/activity` Actividad — **Monitor / audit**: actions vs. notes toggle, action-type filter, search, pagination, detail dialog.
- `/images` Imágenes — **Explore**: visual catalog, duplicate-detection search, pagination, fingerprints (`dHash`, `pHash`, `aHash`, color signature) dialog.
- `/data` Base de datos — **Compare / explore**: read-only shared-table explorer grouped by domain, pagination, JSON row viewer.
- `/settings` Configuración — **Configure (read-only)**: grouped sections for server, AI moderation, AI chat, channels and permissions.
- `/login` — **Decide**: single private sign-in action, no registration path.

## Voice

- Spanish, direct, operational and calm. Name the real action or state: “Revisar casos”, “Ver casos”, “Historial”, “Ver todo”, “Actualizar”, “Reintentar”, “Cerrar sesión”.
- Sentence case in labels and buttons; no exclamation points, filler, marketing speak, emoji or decorative eyebrow labels.
- Errors explain what broke and the recovery path: “No se pudo cargar el resumen” + “Comprueba la conexión con la base de datos y vuelve a intentarlo.” + “Reintentar”.
- Empty states teach the space with domain nouns (casos, acciones, imágenes, servidor). Loading copy names the work (“Cargando resumen”, “Consultando instancia…”).
- Keep forensic detail precise: mono for Discord IDs, hashes, JSON and technical cells; tabular numerals for counts, confidence, latency and timestamps.

## Anti-references

- No previous visual identity: Onest, lavender/apricot palette, `guardia.png`, perforated-card CSS, old custom UI primitives, or a theme toggle.
- No purple/blue gradients, glassmorphism, neon glows, theatrical drop shadows or floating stat cards.
- No nested cards, uniform icon-tile feature grids or pill-shaped controls as a house style.
- No dark-terminal cliché; monospace is for IDs, hashes, JSON and technical data, not body copy.
- No invented metrics, fake write actions, English UI copy or placeholder-only labels.

## Design principles

- **Triage first:** urgent states, pending cases and bot signals read in seconds when the console opens.
- **Legible density:** tables, Discord IDs, timestamps and forensic evidence stay scannable and accurate under pressure; remove chrome that does not help the scan.
- **System coherence:** `apps/web` components and `packages/ui` primitives speak one visual language across shell, cards, filters, tables and dialogs.
- **Operational honesty:** show loading, empty, error, missing-server and read-only states plainly; no decorative deception.
- **Data is the content:** layout follows the moderation objects (cases, actions, images, rows), not generic dashboard decoration.

## Accessibility expectations

- WCAG 2.2 baseline: skip link (“Saltar al contenido”), high-contrast `:focus-visible` rings, complete keyboard navigation, focus moved to `main` on route change, and focus management in dialogs/drawers.
- Native controls first (`<button>` for actions, `<a href>` for navigation), visible labels, ARIA labels on icon-only controls, semantic heading structure and `role="alert"` for failures.
- Charts expose an `<output>` summary and an accessible `sr-only` data table.
- Never color alone: pair semantic tones with text, icon or marker.
- Respect `prefers-reduced-motion`; the global override in `packages/ui/src/styles/globals.css` reduces durations to `0.01ms`.
- Touch targets stay generous on coarse pointers; no hover-only actions.

## Visual foundation

- **Source of truth:** live code in `apps/web` and `packages/ui`, plus `apps/web/PRODUCT.md`.
- **Stack:** Turborepo monorepo; `apps/web` = TanStack Start, React 19, TanStack Router/Query/Form, oRPC, Better Auth, Tailwind CSS v4; `packages/ui` = `@midubot/ui` (`globals.css`, `lib`, `hooks`).
- **UI kit:** HeroUI v3 (`@heroui/react` and `@heroui/styles` 3.2.9) on a single dark theme via `<html lang="es" className="dark" data-theme="dark">`. No theme switcher or light-mode variant.
- **Tokens:** HeroUI semantic tokens in `packages/ui/src/styles/globals.css` are overridden with the Ink & Ember Bento palette: `--background` ink canvas, `--surface` slate tiles, `--hero` warm pending tile, `--sidebar` rail, ember `--accent`, semantic `success`/`warning`/`danger`, and chart series `--chart-*`. Components consume utilities (`bg-surface`, `text-muted`, `bg-hero`, `border-control-border`, …) or `var(--token)`; no raw hex values in app components. Controls use 8px radius, chips 6px, tiles/cards/overlays 12px, and depth is border-led with no blur shadows.
- **Typography:** Inter (`@fontsource/inter` 400/500/600/700) for UI; Geist Mono (`@fontsource/geist-mono` 400/500) for IDs, hashes, technical cells and JSON. Declared in `packages/ui/src/styles/globals.css` `@theme inline`.
- **Brand:** `BrandMark` is the 12×14 pixel-art flame/drop in `apps/web/src/components/brand-mark.tsx`, outer pixels `var(--color-accent)` and core `var(--color-accent-foreground)` with crisp pixel edges. `BrandLockup` pairs it with `font-sans font-semibold tracking-tight`; `midubot` always keeps `translate="no"`. No raster logo exists in `apps/web/public` (`robots.txt` only).
- **Shell:** 256px (`w-64`) sticky sidebar on `lg+` (brand, “Consola” nav: Resumen, Casos IA, Actividad, Imágenes, Base de datos, Configuración; user menu footer); 56px (`h-14`) sticky topbar with guild selector; mobile navigation in a HeroUI Drawer; content column `max-w-7xl` with `px-4 py-6 lg:px-8 lg:py-8`.
- **Resumen layout:** 12-column Bento grid (`gap-4`): warm hero tile with pending count and source rows, 14-day activity chart, bot status strip, open cases accordion, recent activity feed, and four metric tiles; stacks in DOM order on mobile.
- **Data visuals:** HeroUI Cards, Accordion, Chip, Skeleton, EmptyState and Alert; Recharts stacked 14-day bar chart in `ActivityChart` consuming `--color-*` tokens with an sr-only data table; copy controls swap copy icon to check on success.
- **Motion:** short functional transitions only (HeroUI/Tailwind defaults), spinners and skeleton pulse for waiting; no scroll reveals, parallax or bounce.
- **Stale docs:** README still mentions Intent UI, which is not in the live dependencies; live code and `apps/web/PRODUCT.md` win. The live token spec lives in `.commandcode/design/design-system.md`.

## Component rules

- Use HeroUI v3 primitives from `@heroui/react` (`Button`, `Card`, `Chip`, `Accordion`, `Skeleton`, `EmptyState`, `Alert`, `Drawer`, `Dropdown`, `Avatar`, `Typography`, `Toast`) and outline icons from `@heroicons/react/24/outline`; never mix icon sets.
- Shared app components live in `apps/web/src/components` (`AppShell`, `AppSidebar`, `AppNav`, `GuildSwitcher`, `UserMenu`, `SystemStatus`, `CopyButton`, `DefinitionList`, `ActivityChart`, detail dialogs); shared CSS/utilities/exported hooks live in `@midubot/ui`.
- Buttons use HeroUI `Button` / `buttonVariants`: primary for the main action, outline for secondary, ghost for quiet navigation/links, danger for destructive/session actions. One clear primary action per surface.
- Dialogs are controlled with descriptive titles, close predictably, trap focus and restore it to the trigger; do not use modals for long content that belongs on a route.
- Lists and tables stay aligned, use tabular numerals and mono IDs; charts always keep their accessible summary/table. Read-only views never present write affordances.
