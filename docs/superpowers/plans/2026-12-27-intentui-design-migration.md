# Midubot Intent UI Design Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the complete visual design of `apps/web` with Intent UI v4 components and theme while preserving only the 12×14 `BrandMark` shape and all existing routes, data flows, Spanish copy and accessibility.

**Architecture:** Install the public `@intentui` registry into the existing `packages/ui` workspace through shadcn CLI, using Intent UI theme-default tokens and React Aria components. Rewrite `apps/web` shell, routes and shared components as Intent UI compositions, then delete the old design system, assets and dependencies.

**Tech Stack:** Bun 1.5, TypeScript 6, TanStack Start/Router/Query/Form, Tailwind CSS v4, Intent UI v4 / React Aria Components, shadcn 4.24.1, Heroicons, Inter + Geist Mono, Recharts via Intent UI BarChart, Sonner via Intent UI Toast.

**Spec:** `docs/superpowers/specs/2026-12-27-intentui-design-migration-design.md`

## Global Constraints

- Only visual identity inherited: `BrandMark` 12×14 pixel flame/drop shape, recolored with Intent UI tokens. Delete `guardia.png`, Onest, `DESIGN.md`, old CSS and old UI primitives.
- Intent UI components live in `packages/ui/src/components/ui/` and are imported as `@midubot/ui/components/ui/<component>`. Keep package name `@midubot/ui`.
- Public registry only: `@intentui` → `https://intentui.com/r/{name}`. Never use `@irsyad` or premium design resources.
- Theme: `@intentui/theme-default`, dark mode by default via `<html lang="es" className="dark">`, no theme switcher.
- Fonts: `@fontsource/inter` (400/500/600/700) and `@fontsource/geist-mono` (400/500); remove Onest.
- All UI copy remains Spanish. Product name `midubot` keeps `translate="no"`. `<html lang="es">`.
- Preserve routes `/login`, `/`, `/cases`, `/activity`, `/images`, `/data`, `/settings`, Better Auth flows, guild selection, URL search params, pagination, dialogs, readonly-only behavior and accessibility.
- Use TanStack Router for SPA navigation; never force full reloads or lose typed search params.
- Intent UI generated source is API authority: inspect local exports/props before consuming; do not invent props or add comments to generated source.
- Never read `.env`, `.env.local`, `.env.*.local` or gitignored env files.
- No new commits unless the user asks. Do not change package version; suggest a SemVer bump only at the end.
- Verification commands: `bun run check-types`, `bun run lint`, `bun run test`, `bun run build` (run targeted package commands when faster, full root commands before finishing).

## Review Focus

- 14-day activity chart with zero-action days and breakdown types absent on a day: `toChartData` must zero-fill all series, keep all 14 dates and never crash; tested in Task 5.
- Data table cells `null`, booleans, numbers, empty strings and strings longer than 90 chars: exact visible text/title and truncation must survive the table rewrite; tested in Task 9.
- Pagination with `total === 0` and when on the last page: counts and disabled states must stay correct; tested in Task 4.
- URL search clear/back behavior: clearing must not re-commit old term, browser back restores URL value; existing `apps/web/src/hooks/use-url-search.test.jsx` must stay green in Tasks 4, 6, 7 and 8.
- Login validation rejects invalid email and passwords shorter than 8 chars and accepts valid credentials before auth; tested in Task 4.

---

### Task 1: Install Intent UI theme and components in `packages/ui`

**Files:**
- Create: `packages/ui/components.json`
- Create: `packages/ui/src/components/ui/*.tsx` (generated: `button`, `link`, `sidebar`, `dialog`, `sheet`, `tooltip`, `card`, `badge`, `heading`, `text`, `separator`, `description-list`, `skeleton`, `loader`, `note`, `toggle-group`, `native-select`, `toast`, `avatar`, `container`, `text-field`, `field`, `input`, `search-field`, `menu`, `dropdown`, `popover`, `table`, `checkbox`, `chart`, `bar-chart`)
- Create: `packages/ui/src/lib/primitive.ts`, `packages/ui/src/hooks/use-mobile.ts` (generated)
- Create: `packages/ui/src/components/theme-provider.tsx`
- Modify: `packages/ui/src/styles/globals.css`
- Modify: `packages/ui/src/lib/utils.ts`
- Modify: `packages/ui/package.json` (CLI dependency installs)

**Interfaces:**
- Consumes: existing workspace aliases `@midubot/ui/*` and package exports in `packages/ui/package.json`.
- Produces:
  - Registry components importable as `@midubot/ui/components/ui/<name>`; helper `cx` in `@midubot/ui/lib/primitive`; hook `useIsMobile` in `@midubot/ui/hooks/use-mobile`; plain `cn` re-exported from `@midubot/ui/lib/utils` (`export { cn } from "cn"`).
  - `ThemeProvider({ children, defaultTheme = "system", storageKey = "iut" }: ThemeProviderProps)`, `useTheme(): ThemeProviderState`, `type Theme = "dark" | "light" | "system"` in `@midubot/ui/components/theme-provider`, copied from official Intent UI TanStack Start starter.
  - Intent UI theme tokens from `@intentui/theme-default` in `packages/ui/src/styles/globals.css` plus `@source` lines covering `apps/web/src` and `packages/ui/src`.

- [ ] **Step 1: Create `packages/ui/components.json`**

Use `tailwind.css: "src/styles/globals.css"`, `rsc: false`, `tsx: true`, `tailwind.config: ""`, `baseColor: "neutral"`, `cssVariables: true`, aliases `components`/`ui` → `@midubot/ui/components`, `lib` → `@midubot/ui/lib`, `hooks` → `@midubot/ui/hooks`, `utils` → `@midubot/ui/lib/utils`, `registries: { "@intentui": "https://intentui.com/r/{name}" }`.

- [ ] **Step 2: Reset stylesheet to Tailwind v4 + sources**

Replace `packages/ui/src/styles/globals.css` with `@import "tailwindcss";` and correct `@source` paths (`../../../../apps/web/src/**/*.{ts,tsx}` and `../../src/**/*.{ts,tsx}` from `packages/ui/src/styles/`).

- [ ] **Step 3: Add theme and components through the registry**

Run in `packages/ui`:
`bunx --bun shadcn@4.24.1 add @intentui/theme-default -y`
then:
`bunx --bun shadcn@4.24.1 add @intentui/button @intentui/link @intentui/sidebar @intentui/card @intentui/badge @intentui/heading @intentui/text @intentui/separator @intentui/description-list @intentui/skeleton @intentui/loader @intentui/note @intentui/toggle-group @intentui/native-select @intentui/toast @intentui/avatar @intentui/container @intentui/text-field @intentui/field @intentui/input @intentui/search-field @intentui/menu @intentui/table @intentui/dialog @intentui/sheet @intentui/tooltip @intentui/bar-chart -y`

Expected: CLI resolves recursive dependencies, installs React Aria/Heroicons/tailwind-variants/recharts/tw-animate-css/cn as needed, writes files under `packages/ui/src/components/ui/`, `src/lib/primitive.ts`, `src/hooks/use-mobile.ts`, and updates `globals.css` theme variables. Confirm `globals.css` has `@plugin "tailwindcss-react-aria-components"`, `@custom-variant dark`, `@theme inline`, `:root`, `.dark`, and keeps the corrected `@source` paths. If CLI overwrites/relocates `@source`, fix paths again.

- [ ] **Step 4: Add official theme provider and normalize `cn`**

Copy the official Intent UI TanStack Start `theme-provider.tsx` implementation to `packages/ui/src/components/theme-provider.tsx` (exports `ThemeProvider`, `useTheme`, types above). Check `packages/ui/src/components/ui/toast.tsx` import path; ensure it resolves to this file (for example `@midubot/ui/components/theme-provider` or relative import if CLI rewrites differently). Replace `packages/ui/src/lib/utils.ts` with `export { cn } from "cn";`. Keep old primitives for now; they are deleted in Task 11 after consumers migrate.

- [ ] **Step 5: Verify packages/ui compiles**

Run: `bunx turbo run check-types -F @midubot/ui`.
Expected: PASS. Then inspect local exports of generated `dialog`, `menu`, `sidebar`, `table`, `bar-chart` before later tasks.

---

### Task 2: Theme runtime, fonts, root layout, logo and loader

**Files:**
- Modify: `apps/web/package.json` (add `@fontsource/inter`, `@fontsource/geist-mono`)
- Modify: `apps/web/src/index.css`
- Modify: `apps/web/src/routes/__root.tsx`
- Modify: `apps/web/src/components/brand-mark.tsx`
- Modify: `apps/web/src/components/page-loader.tsx`

**Interfaces:**
- Consumes: `ThemeProvider`/`useTheme`, Intent UI `Toast`, `Button`, `Note`/`Card`/`Heading`/`Text`, `Loader` from Task 1.
- Produces: `BrandMark({ size?: number; className?: string })` and `BrandLockup({ size?: number })` same props with token fills; root document wraps routes in `ThemeProvider defaultTheme="dark"` and renders Intent UI `Toast position="bottom-right"`; `PageLoader()` uses Intent UI loader/BrandMark.

- [ ] **Step 1: Install fonts and replace app stylesheet**

Add `@fontsource/inter` and `@fontsource/geist-mono` to `apps/web/package.json` (bun install). Replace `apps/web/src/index.css` with `@import "@midubot/ui/globals.css";` and imports for Inter 400/500/600/700 and Geist Mono 400/500. Delete all old `.frame`, `.night`, `.pass`, `.login-*`, `.activity-bar`, `.detail-label`, `.evidence`, `.select-field`, `.case-*`, `.gallery`, `.record-link`, `.more-link` rules.

- [ ] **Step 2: Update root layout and error screen**

In `apps/web/src/routes/__root.tsx`: render `<html lang="es" className="dark">`; keep `HeadContent`/`Scripts`/`Outlet`; remove Onest preload link and `theme-color` `#141426`; wrap `<Outlet />` and `<Toast position="bottom-right" />` in `<ThemeProvider defaultTheme="dark">`. Rewrite `RootError` with Intent UI `main`, `Card`/`CardContent`, `Heading`, `Text`, `Button intent="outline" size="sm"` and a TanStack `Link` styled with Intent UI classes for "Ir al resumen". Keep Spanish messages and `role="alert"`.

- [ ] **Step 3: Restyle logo and loader**

In `brand-mark.tsx`: keep `outerRows`, `coreRows`, `viewBox="0 0 12 14"`, `shapeRendering="crispEdges"`, `aria-hidden="true"`; change fills to `var(--color-primary)` (outer) and `var(--color-primary-foreground)` (core); remove `brand-mark` class. Restyle `BrandLockup`: keep `translate="no"`, icon + `midubot`, `inline-flex items-center gap-2 font-sans font-semibold tracking-tight`, size via `style={{ fontSize: size }}` or theme text size. `PageLoader`: centered background, `BrandMark` with `animate-pulse` and `Loader` or text from Intent UI tokens.

- [ ] **Step 4: Verify build and tests**

Run: `bun run check-types -F web`, `bun test --cwd apps/web` (or `bun run test -F web`). Expected: PASS with old primitives/components still compiling until their tasks.

---

### Task 3: Intent UI Sidebar shell, navigation and account controls

**Files:**
- Modify: `apps/web/src/components/app-shell.tsx`
- Create: `apps/web/src/components/app-sidebar.tsx`
- Modify: `apps/web/src/components/app-nav.tsx`
- Modify: `apps/web/src/components/guild-switcher.tsx`
- Modify: `apps/web/src/components/user-menu.tsx`
- Modify: `apps/web/src/components/system-status.tsx`
- Delete: `apps/web/src/components/topbar.tsx`, `apps/web/src/components/mobile-nav.tsx`

**Interfaces:**
- Consumes: Task 1 `SidebarProvider`, `Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarFooter`, `SidebarInset`, `SidebarNav`, `SidebarTrigger`, `SidebarItem`/nav primitives, `Sheet` (inside `Sidebar`), `Menu*`, `Button`, `Avatar`, `Badge`, `useSidebar`; existing `useGuild`, `authClient`, `useQueryClient`, `useNavigate`, `toast`.
- Produces: `AppShell({ user: { name: string; email: string } })` same route-level props; `AppSidebar({ user })`; `AppNav()` no props; `GuildSwitcher()` no props; `UserMenu({ user })`; `SystemStatus()` no props. Routed links preserve TanStack navigation and active state (`isCurrent`/`aria-current="page"`), close mobile sidebar after navigation, and keep skip link + focus handoff to `main`.

- [ ] **Step 1: Rewrite shell with SidebarProvider/SidebarInset**

`AppShell` renders `GuildProvider` → `SidebarProvider` → `AppSidebar` + `SidebarInset`. Keep skip link "Saltar al contenido" and existing `mainRef` focus on pathname change. `SidebarInset` contains a sticky `SidebarNav` with `SidebarTrigger` and right-side `GuildSwitcher`, then content wrapper (`Container` or `mx-auto w-full max-w-7xl px-4 py-6 lg:px-6`). Move the user menu into sidebar footer; keep route outlet inside main content.

- [ ] **Step 2: Compose sidebar navigation**

Create `AppSidebar`: `Sidebar collapsible="dock"` + `SidebarRail`; `SidebarHeader` with `BrandLockup`; `SidebarContent` with `SidebarSectionGroup`/`SidebarSection`; 6 destinations (Resumen, Casos IA, Actividad, Imágenes, Base de datos, Configuración) with Heroicons equivalents from `@heroicons/react/24/outline`, labels in `SidebarLabel`, tooltip strings for docked mode. Use TanStack Router `Link` with Intent UI sidebar classes/component primitives so navigation stays client-side and typed; active route gets `isCurrent`/`aria-current="page"`. Close mobile `Sheet` using `useSidebar()` when navigating if the generated sheet doesn't auto-close.

- [ ] **Step 3: Rewrite guild switcher, user menu and status**

Use Intent UI `MenuTrigger`/`Menu`/`MenuItem`/`MenuSection`/`MenuHeader`/`MenuSeparator` and `Button`/`Avatar`. Preserve loading `Skeleton`, error/no-guild text, current guild display (`shortId`), server stats, active check icon, `setGuildId`, `initials`, email, `SystemStatus`, sign-out error/success toasts and `navigate({ to: "/login" })`. Replace Lucide icons with Heroicons equivalents. `SystemStatus` uses Badge/dot with success/muted tokens and keeps date title/tooltip.

- [ ] **Step 4: Verify shell compiles**

Run: `bun run check-types -F web`, `bun run lint -F web`. Expected: PASS. Manually confirm no import of `topbar` or `mobile-nav` remains.

---

### Task 4: Shared page/form/state components, login and schema test

**Files:**
- Modify: `apps/web/src/components/page-header.tsx`
- Modify: `apps/web/src/components/search-field.tsx`
- Modify: `apps/web/src/components/state-views.tsx`
- Modify: `apps/web/src/components/definition-list.tsx`
- Modify: `apps/web/src/components/segment-control.tsx`
- Modify: `apps/web/src/components/guild-boundary.tsx`
- Modify: `apps/web/src/components/sign-in-form.tsx`
- Create: `apps/web/src/lib/login-schema.ts`
- Modify: `apps/web/src/routes/login.tsx`
- Test: `apps/web/src/lib/login-schema.test.js`
- Test: `apps/web/src/components/state-views.test.jsx`

**Interfaces:**
- Consumes: Task 1 components (`Heading`, `Text`, `Card*`, `Button`, `SearchField`/`SearchInput`, `TextField`, `Label`, `Input`, `FieldError`, `Note`, `ToggleGroup`, `ToggleGroupItem`, `DescriptionList*`, `Skeleton`, `Loader`, `Badge`, `Toast`), Task 2 `BrandLockup`.
- Produces same app component APIs:
  - `PageHeader({ title, description?, meta?, actions? })`, `SectionHeader({ title, description?, aside? })`
  - `SearchField({ id, label, value, onChange, placeholder? })`, `CopyButton({ value, label?, className? })`
  - `SegmentControl<T extends string>({ label, value, options, onChange })`
  - `LoadingBlock`, `ErrorState`, `EmptyState`, `Pagination`, `TableSkeleton` with existing props; plus exported `getPaginationState(page: number, pageSize: number, total: number): { totalPages: number; start: number; end: number }` from `state-views.tsx`.
  - `IdValue`, `IdChip`, `IdList`, `TypedIdList`, `BoolLabel`, `DefinitionList` same props.
  - `loginSchema` exported from `@/lib/login-schema` (zod object matching current rules: valid email message `"Introduce un correo electrónico válido"`, password min 8 message `"La contraseña debe tener al menos 8 caracteres"`).
- `GuildQueryBoundary` keeps existing props and behavior using new state views.

- [ ] **Step 1: Add login schema test first**

Create `login-schema.test.js` asserting invalid email and short password fail with exact Spanish messages, valid email+8-char password passes. Run `bun test apps/web/src/lib/login-schema.test.js`: expected FAIL because module missing.

- [ ] **Step 2: Extract login schema and adapt SignInForm/login**

Create `loginSchema` in `apps/web/src/lib/login-schema.ts`, import it in `SignInForm`. Rewrite form with Intent UI `TextField`, `Label`, `Input`, `FieldError`, `Note intent="danger"`, primary `Button` full width with pending/loading state, password visibility `Button intent="plain" size="sq-sm"` with Heroicons eye icons, keeping TanStack Form, zod, `onSubmitInvalid` focus, authClient call, query clear, toast, navigate `/`. Rewrite `routes/login.tsx` as centered `Card` with BrandLockup header, subtitle "Consola de moderación", form and ShieldCheck footer text "Solo para el equipo de moderación". Run test: expected PASS.

- [ ] **Step 3: Rewrite shared components**

Adapt `page-header.tsx` to `Heading`/`Text`; `search-field.tsx` to `SearchField`/`SearchInput` (controlled `value`/`onChange` string) and `CopyButton` to `Button intent="plain" size="sq-sm"`; `segment-control.tsx` to `ToggleGroup` single selection with option counts; `definition-list.tsx` to `DescriptionList`/`DescriptionTerm`/`DescriptionDetails` plus mono token chips/badges; `state-views.tsx` to `Loader`, `Note`/retry `Button`, `EmptyState` with Intent UI text/button, `Skeleton` table rows, `Pagination` with Intent UI `Button`/`Text`. Keep `getPaginationState` pure logic returning `totalPages = Math.max(1, Math.ceil(total / pageSize))`, `start = total === 0 ? 0 : (page - 1) * pageSize + 1`, `end = Math.min(total, page * pageSize)`.

- [ ] **Step 4: Add pagination boundary test and run shared checks**

Create `state-views.test.jsx` importing `getPaginationState`: assert `(1, 15, 0)` → `{ totalPages: 1, start: 0, end: 0 }`; `(2, 15, 20)` → `{ totalPages: 2, start: 16, end: 20 }`; `(1, 20, 40)` → `{ totalPages: 2, start: 1, end: 20 }`. Run `bun test apps/web/src/components/state-views.test.jsx apps/web/src/hooks/use-url-search.test.jsx apps/web/src/lib/login-schema.test.js` and `bun run check-types -F web`, `bun run lint -F web`. Expected: all PASS.

---

### Task 5: Overview route, ActivityChart and metric cards

**Files:**
- Modify: `apps/web/src/routes/_auth/index.tsx`
- Modify: `apps/web/src/components/activity-chart.tsx`
- Create: `apps/web/src/components/metric-cards.tsx`
- Delete: `apps/web/src/components/metric-strip.tsx`
- Test: `apps/web/src/components/activity-chart.test.jsx` (replace old day-button test)

**Interfaces:**
- Consumes: Task 1 `Card*`, `Button`, `Badge`, `DescriptionList`, `Skeleton`, `BarChart` (and its `config`/`type`/`dataKey`/`containerHeight`), `useIsMobile`, Task 4 shared components and dialogs/helpers.
- Produces:
  - `ActivityChart({ daily: DailyPoint[]; breakdown: BreakdownItem[] })` same props; exported pure `toChartData(daily: DailyPoint[], breakdown: BreakdownItem[]): ChartRow[]` where `ChartRow = Record<string, string | number>` with keys `date`, `label` and one numeric key per action type zero-filled, plus `<output>` summary ("N acciones en los últimos 14 días") and `sr-only` table with all rows/columns.
  - `MetricItem` and `MetricCards({ items: MetricItem[] })` rendering Intent UI stats cards.
  - Overview route keeps all data queries/refetch/error/loading states; replaces `PendingPass` with Intent UI `Card` summary + links to `/cases`, replaces `SystemInfo` container with `Card` + `DescriptionList`, `PendingList`/`RecentActions` with `Card` lists, and uses `MetricCards`.

- [ ] **Step 1: Write chart data test first**

Replace `activity-chart.test.jsx` with tests for `toChartData` importing from `./activity-chart`: input two days (one with `image_duplicate: 3`, one zero) and breakdown `[{ actionType: "image_duplicate", total: 3 }, { actionType: "puff", total: 0 }]`; assert both rows exist, `image_duplicate` and `puff` are numeric on both rows (zero-filled), `date` kept and `label` short date. Run `bun test apps/web/src/components/activity-chart.test.jsx`: expected FAIL before helper exists.

- [ ] **Step 2: Implement `ActivityChart` with Intent UI BarChart**

Implement `toChartData` and `ActivityChart`: map breakdown/action types to data keys, use `BarChart` with `type="stacked"`, `dataKey="label"`, `config` labels from `actionTypeLabel`, colors from Intent UI chart/semantic tokens, responsive `containerHeight` via `useIsMobile` or fixed bound, legend/tooltip Spanish labels/values; keep `<output>` summary and `<details>`/`sr-only` table. Remove old pixel bar classes and clickable day buttons. Run chart test: expected PASS.

- [ ] **Step 3: Add MetricCards and rewrite Overview**

Create `metric-cards.tsx` with Intent UI `Card`/`CardHeader`/`CardTitle`/`CardContent` (or `CardDescription`) showing label, value and hint. Rewrite `_auth/index.tsx` sections using `PageHeader`, `Card`, `Badge`, `DescriptionList`, `MetricCards`, `ActivityChart`, `EmptyState`, `GuildQueryBoundary`; keep all queries, links/search objects, `format*` calls, `SystemStatus`, and Spanish copy. Use Heroicons for Refresh/Arrow/Chevrons/Briefcase/Shield icons. Delete `metric-strip.tsx`.

- [ ] **Step 4: Verify overview**

Run: `bun test apps/web/src/components/activity-chart.test.jsx`, `bun run check-types -F web`, `bun run lint -F web`. Expected: PASS.

---

### Task 6: Cases route and case detail dialog

**Files:**
- Modify: `apps/web/src/routes/_auth/cases.tsx`
- Modify: `apps/web/src/components/case-detail-dialog.tsx`

**Interfaces:**
- Consumes: Task 4 `PageHeader`, `SearchField`, `SegmentControl`, `EmptyState`, `Pagination`, `TableSkeleton`, `DefinitionList`, `IdValue`; Task 1 `Card*`, `Badge`, `Button`, `Dialog`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogBody`, `DialogFooter`, `DialogClose`/close icon; existing `useUrlSearch`, `useValidPage`, `orpc.cases.list`, `caseLabel`, `resolutionInfo`, `SOURCE_LABELS`.
- Produces: `CaseDetailDialog({ item: CaseItem | null; onClose: () => void })` with same props using controlled Intent UI `Dialog` (`isOpen={item !== null}`, `onOpenChange` calls `onClose` on dismiss) and accessible title/description; route keeps all search schema params (`source`, `status`, `q`, `page`), stats counts, pagination and empty copy logic.

- [ ] **Step 1: Rewrite cases page composition**

Use `ToggleGroup` via `SegmentControl` for source/status counts; `SearchField` for URL query; case items in Intent UI `Card` components (responsive stacked layout on mobile, grid columns on md) with `Badge`, `formatPercent`, mono IDs, action text, `Button intent="plain"`/"Ver caso #{id}" opening dialog, preserving `aria-busy` while fetching. Keep pagination and `EmptyState` clear-search action. Replace Lucide with Heroicons.

- [ ] **Step 2: Rewrite CaseDetailDialog**

Use controlled Intent UI `Dialog` with `DialogHeader`, `DialogTitle` (`Caso #{id} · fuente`), `DialogDescription` date, `DialogBody` with badges/confidence/prompt pending, message content in tokens (`font-sans` pre/Note), Motivo, Detalles with `DescriptionList`; preserve `buildDetailItems`, feedback/prompt handling, `IdValue` copy buttons. Ensure closing via close button/Escape/backdrop calls `onClose`.

- [ ] **Step 3: Verify cases**

Run: `bun run check-types -F web`, `bun run lint -F web`, `bun run test -F web`. Expected: PASS.

---

### Task 7: Activity route and action detail dialog

**Files:**
- Modify: `apps/web/src/routes/_auth/activity.tsx`
- Modify: `apps/web/src/components/action-detail-dialog.tsx`

**Interfaces:**
- Consumes: Task 4 shared components, Task 1 `ToggleGroup`, `NativeSelect` (+ `Label`/`Field`), `Card*`, `Badge`, `Dialog*`, `Button`; existing `useActivityQueries`, `useUrlSearch`, `useValidPage`, `orpc.activity.*`, action/note types.
- Produces: same route search schema (`kind`, `type`, `q`, `page`) and `ActionDetailDialog({ item: ActionItem | null; onClose: () => void })` with controlled Intent UI Dialog; actions and notes lists rendered with Intent UI cards/text/badges and pagination preserved.

- [ ] **Step 1: Rewrite activity controls and lists**

Use `SegmentControl` for Acciones/Notas counts; `NativeSelect` wrapped with `Label`/field styling for action type filter (preserve current option list + out-of-breakdown current type). Actions list: Intent UI `Card`/list rows with `Badge`, date, reason, mono IDs, "Ver detalle" `Button intent="plain"`, `aria-busy`. Notes list: 2-column grid of `Card`s with Heroicon, content `whitespace-pre-wrap`, author/date footer. Keep search field, pagination, empty states, loading/error.

- [ ] **Step 2: Rewrite ActionDetailDialog**

Controlled Intent UI `Dialog` with title `Acción #{id}`, description type + date, body badges/manual-vs-automatic note, Motivo, `DescriptionList` data with `IdValue`, detail JSON in monospaced token block (`pre` with bg-muted/rounded/overflow-auto/wrap) or muted empty text. Keep `formatJson`, copy buttons, close handlers.

- [ ] **Step 3: Verify activity**

Run: `bun run check-types -F web`, `bun run lint -F web`, `bun run test -F web`. Expected: PASS.

---

### Task 8: Images route, detail dialog and fingerprint tokens

**Files:**
- Modify: `apps/web/src/routes/_auth/images.tsx`
- Modify: `apps/web/src/components/image-detail-dialog.tsx`
- Modify: `apps/web/src/components/fingerprint.tsx`

**Interfaces:**
- Consumes: Task 4 `PageHeader`, `SearchField`, `EmptyState`, `Pagination`, `CopyButton`, Task 1 `Card*`, `Badge`, `Skeleton`, `Dialog*`, `Button`; existing `ImagePreview`, `BitGrid`, `ColorSignature`, `orpc.images.list`, `useUrlSearch`, `useValidPage`.
- Produces: Images gallery with Intent UI Cards and tokenized `ImagePreview`/`BitGrid`/`ColorSignature`; `ImageDetailDialog({ image: ImageRecord | null; onClose: () => void })` using controlled Intent UI `Dialog size="3xl"`; preserve fingerprint logic and URL/copy/open actions.

- [ ] **Step 1: Rewrite images page**

`PageHeader` with `SearchField` and coverage meta; gallery `<ul className="grid ...">` of Intent UI `Card`s (aspect 4:3 preview, name, `#id`, dimensions, date, complete/partial `Badge` or status dot with success/warning tokens), cursor/focus ring styles, click opens detail; `ImagesSkeleton` uses Intent UI `Skeleton` in responsive grid. Preserve empty search vs no images copy, invalid page handling, pagination.

- [ ] **Step 2: Rewrite image detail and fingerprint tokens**

Controlled Intent UI Dialog `size="3xl"` with header image name + metadata, body 2-column grid: preview + URL mono block + `CopyButton` + external link (Heroicon ArrowTopRightOnSquare), hashes `BitGrid` x3 + `ColorSignature` + stored values with copy buttons. Keep `fingerprint.tsx` logic (`hashBits`, `colorSignatureCells`, `ImagePreview` fallback/load states); swap old classes to Intent UI tokens (`bg-muted`, `bg-secondary`, `bg-primary`, `text-muted-foreground`, `border`, `rounded-lg` etc.), keep `aria-hidden`/figcaption semantics.

- [ ] **Step 3: Verify images**

Run: `bun run check-types -F web`, `bun run lint -F web`, `bun run test -F web`. Expected: PASS.

---

### Task 9: Database route with Intent UI Table and cell formatter

**Files:**
- Modify: `apps/web/src/routes/_auth/data.tsx`
- Create: `apps/web/src/lib/cells.ts`
- Test: `apps/web/src/lib/cells.test.js`
- Delete: `apps/web/src/components/data-table.tsx`

**Interfaces:**
- Consumes: Task 1 `Table`, `TableHeader`, `TableColumn`, `TableBody`, `TableRow`, `TableCell`, `Card*`, `Button`, `NativeSelect`, `Label`, `Skeleton`, `ToggleGroup`/buttons, Task 4 `PageHeader`, `EmptyState`, `ErrorState`, `Pagination`, `TableSkeleton`, `SearchField` copy button; existing `orpc.database.tables/rows`, `useValidPage`, `formatNumber`, `formatJson`.
- Produces: `formatCellValue(value: CellValue): { kind: "null" | "boolean" | "number" | "empty" | "string"; text: string; fullText?: string }` and `type CellValue = string | number | boolean | null` in `@/lib/cells`; `data.tsx` uses it, Intent UI `Table`, and controlled row detail Dialog; route search (`table`, `page`) and grouped tables preserved.

- [ ] **Step 1: Write cell formatter test first**

Create `apps/web/src/lib/cells.test.js`: `formatCellValue(null)` → `{ kind: "null", text: "null" }`; `formatCellValue(true)` → `{ kind: "boolean", text: "true" }`; `formatCellValue(1234)` → `{ kind: "number", text: formatNumber(1234) }` (allow formatNumber import or expect `"1.234"`/locale output); `formatCellValue("")` → `{ kind: "empty", text: "\"\"" }`; long string 91 chars → `{ kind: "string", text: first 90 + "…", fullText: original }`. Run `bun test apps/web/src/lib/cells.test.js`: expected FAIL module missing.

- [ ] **Step 2: Implement `cells.ts` and integrate**

Implement `formatCellValue` with the exact rules above (number uses `formatNumber`, string >90 truncated to 90 + ellipsis, fullText only when truncated or original string as title). Run test: expected PASS.

- [ ] **Step 3: Rewrite data page with Intent UI Table**

Keep layout `lg:grid-cols-[16rem_minmax(0,1fr)]`: mobile `NativeSelect` with groups/options; desktop Intent UI `Card` nav with grouped buttons/icons and active `aria-current`/secondary styling. Right section: header title, mono key badge/text, total count, description; Intent UI `Table aria-label` with dynamic columns from `data.columns` (first column `isRowHeader`, `TableColumn` keys) plus "Registro" column; `TableBody items={data.rows}` with `TableRow id={rowKey(...)}`, `TableCell` rendering `formatCellValue` (mono/truncated/title), last cell `Button intent="plain" size="xs/sm"` "Ver" with `aria-label`; empty state via `renderEmptyState`/`EmptyState`; loading `Skeleton`; error `ErrorState`; pagination preserved. Remove `data-table.tsx`. Replace Lucide icons with Heroicons (Database/Refresh).

- [ ] **Step 4: Rewrite row detail dialog and verify**

Controlled Intent UI `Dialog` (`isOpen={row !== null}`, `onOpenChange` calls `onClose`): `DialogHeader` title `Fila de {tableLabel}`, description table key/fila number, `DialogBody` with label and `CopyButton value={json}` and `<pre>` mono token block (`bg-muted`/`bg-secondary`, rounded, `overflow-auto`, `whitespace-pre-wrap`, `break-words`). Run `bun test apps/web/src/lib/cells.test.js`, `bun run check-types -F web`, `bun run lint -F web`. Expected: PASS.

---

### Task 10: Settings route with Cards and DescriptionList

**Files:**
- Modify: `apps/web/src/routes/_auth/settings.tsx`

**Interfaces:**
- Consumes: Task 4 `PageHeader`, `DefinitionList`, `IdChip`, `IdList`, `TypedIdList`, `BoolLabel`, Task 1 `Card*`, `Badge`, `Skeleton`, `Note`, `Button`, `DescriptionList` helpers; existing `orpc.settings.get`, labels/format functions.
- Produces: Settings page preserving all 4 sections and field data, read-only copy, loading/error states, refresh button and `lg:grid-cols-2` Intent UI Card layout.

- [ ] **Step 1: Rewrite settings sections**

Grid `lg:grid-cols-2` of `Card`s with `CardHeader` (Heroicon + title via `CardTitle`), `CardContent` containing `DefinitionList`/`DescriptionList` for all server, AI moderation, chat and channels/permissions fields. Use `Badge`/mono chips for IDs and booleans, `Note`/muted `Text` for empty notes; keep `SubHeading` as `Heading`/`Text` token styling, `format*` calls and `aria`/Spanish strings. Replace Lucide section icons with Heroicons. Loading skeleton uses Intent UI `Skeleton` cards; keep `GuildQueryBoundary`.

- [ ] **Step 2: Verify settings**

Run: `bun run check-types -F web`, `bun run lint -F web`, `bun run test -F web`. Expected: PASS.

---

### Task 11: Remove old design system/assets, update docs and full verification

**Files:**
- Delete: old `packages/ui/src/components/{badge,button,dialog,input,label,menu,skeleton,sonner,textarea,tooltip}.tsx`
- Delete: `apps/web/src/components/metric-strip.tsx` (if not already), `data-table.tsx` (if not already), `topbar.tsx`, `mobile-nav.tsx` (if not already)
- Delete: `apps/web/DESIGN.md`
- Delete: `apps/web/public/guardia.png`, `apps/web/public/onest-latin.woff2`, `apps/web/public/onest-LICENSE.txt`
- Modify: `packages/ui/package.json`, `apps/web/package.json` (remove `@base-ui/react`, `class-variance-authority`, `lucide-react`/`sonner` if unused; keep Intent UI deps)
- Modify: `PRODUCT.md` (only stack/redesign constraint lines referencing `@base-ui/react`/old identity)
- Modify: `README.md` (`packages/ui` description)
- Check: all `apps/web/src` and `packages/ui/src` files for stale imports/classes/assets.

**Interfaces:**
- Consumes all prior tasks.
- Produces final repo state with only Intent UI primitives + logo + app compositions; no old visual code; full verification green.

- [ ] **Step 1: Delete old primitives, assets and CSS references**

Remove the old files/dirs listed above (verify no consumer imports remain first with `rg`). Remove old deps from `packages/ui/package.json` and `apps/web/package.json` if no remaining imports (`rg "@base-ui/react|class-variance-authority|lucide-react|sonner" apps/web/src packages/ui/src`). Do not remove `sonner` if Intent UI toast needs it; keep it. Run `bun install` to update lockfile.

- [ ] **Step 2: Scan for leftovers**

Run:
`rg -n "@base-ui|class-variance-authority|guardia\.png|onest|bg-ink|bg-surface|text-meta|text-micro|rounded-control|panel|pass-seam|case-row" apps/web/src packages/ui/src` and `rg -n "@midubot/ui/components/(button|badge|dialog|input|label|menu|skeleton|sonner|textarea|tooltip)" apps/web/src`.
Expected: no stale matches (except intentional new component folder paths). Confirm `apps/web/public` only has `robots.txt` (old design assets gone) and no `.env*` touched.

- [ ] **Step 3: Update docs**

Update `PRODUCT.md` stack/constraint lines to describe Intent UI v4 + `@midubot/ui` without altering functional requirements; update `README.md` `packages/ui` description from shadcn primitives to Intent UI components (`@midubot/ui`). Keep `public/images/midubot_banner.png` and `robots.txt`.

- [ ] **Step 4: Full verification**

Run in repo root:
`bun run check-types`
`bun run lint`
`bun run test`
`bun run build`
Expected: all pass. If any test fails, fix within the owning task before closing; do not leave skipped/failing tests. Note manual checks from spec if env/DB available; never read `.env*`. Final reply to user: summarize changes, mention verification results, note any skipped manual visual checks, and suggest `chore: bump version to X.Y.Z` (do not bump without user approval).
