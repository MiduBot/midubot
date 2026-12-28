# Midubot web: migración visual a Intent UI

## Intención y por qué

Reemplazar por completo el diseño visual de `apps/web` por Intent UI v4
(componentes open source basados en React Aria + Tailwind CSS v4), usando el
registry público `@intentui` mediante el CLI de shadcn que ya está instalado en
el repo. El único elemento visual heredado es la silueta pixel-art 12×14 de la
llama/gota de `BrandMark`. El resto de la identidad anterior se elimina.

La consola sigue siendo privada, en español y para moderación de la comunidad
midudev. El objetivo es que se vea y se comporte como una aplicación hecha con
Intent UI, sin cambiar datos, backend, auth ni flujos de producto.

## Goals

- Instalar `@intentui/theme-default` y los componentes Intent UI necesarios en
  `packages/ui` usando el registry público `@intentui`.
- Sustituir todo primitivo, clases propias y composición visual anterior por
  componentes Intent UI: `Sidebar`, `Sheet`, `Card`, `Table`, `Dialog`, `Menu`,
  `TextField`, `SearchField`, `ToggleGroup`, `NativeSelect`, `Badge`, `Note`,
  `DescriptionList`, `Button`, `Skeleton`, `Loader`, `Toast`, `BarChart`, etc.
- Adoptar el shell `Sidebar` en escritorio y `Sheet` en móvil, manteniendo la
  navegación, el selector de servidor y el menú de cuenta.
- Mantener intactas estas rutas y flujos:
  - `/login`: login privado con correo y contraseña.
  - `/`: resumen con pendientes, gráfico de actividad de 14 días, casos
    abiertos, actividad reciente, métricas y estado del bot.
  - `/cases`: filtros por fuente/estado, búsqueda en URL, paginación y diálogo
    de detalle.
  - `/activity`: alternancia acciones/notas, filtro por tipo, búsqueda en URL,
    paginación y diálogo de detalle.
  - `/images`: catálogo visual, búsqueda, paginación, huellas y diálogo de
    detalle.
  - `/data`: explorador de solo lectura con selector de tablas, paginación y
    visor JSON por fila.
  - `/settings`: ajustes de solo lectura en secciones.
- Mantener accesibilidad: `lang="es"`, skip link, foco visible, foco en `main`
  al cambiar de ruta, diálogos con título/descripción, tablas accesibles con
  cabecera de fila, tabla `sr-only` del gráfico, `prefers-reduced-motion`,
  `aria-busy`/`role="alert"` donde ya existían.
- Verificar con typecheck, lint, build y tests.

## Non-goals

- No comprar ni usar Design Intent UI premium (`@irsyad`, bloques, templates).
- No cambiar API, base de datos, auth, bot ni lógica de negocio.
- No añadir selector de tema claro/oscuro ni preferencias nuevas. Se usa el
  tema default de Intent UI con modo oscuro por defecto.
- No añadir capacidades de escritura que la API no tiene.
- No migrar iconos ni dependencias fuera de la UI web.

## Anti-goals

- No reintroducir credenciales perforadas, `guardia.png`, Onest, paleta
  lavanda/albaricoque, sombras propias ni CSS de diseño anterior.
- No mezclar primitivos viejos (`@base-ui/react`, CVA, `sonner.tsx` propio) con
  Intent UI en la UI final.
- No romper rutas, search params, paginación, filtros, estados vacíos/carga/error
  ni el idioma español de los textos.

## Constraints

- Monorepo Bun + Turborepo. `apps/web`: TanStack Start, React 19, Tailwind v4.
  `packages/ui`: paquete compartido `@midubot/ui` consumido por `apps/web`.
- Tailwind v4 y alias actuales: `@/*` en `apps/web`, `@midubot/ui/*` en
  `packages/ui` y en `apps/web/tsconfig.json`; exports de `@midubot/ui` ya
  cubren `./components/*`, `./lib/*`, `./hooks/*` y `./globals.css`.
- Intent UI se instala como código fuente editable vía `shadcn` 4.24.1. Los
  archivos generados viven en `packages/ui/src/components/ui/` y se importan
  como `@midubot/ui/components/ui/<componente>`. `lib/primitive.ts` y
  `hooks/use-mobile.ts` se generan bajo `packages/ui/src/`.
- La autoridad de API es el código instalado; hay que leer sus exports reales
  antes de consumirlos y no inventar props (`intent`, `onPress`, `isDisabled`,
  etc.).
- El logo conserva solo la forma geométrica 12×14 de `BrandMark`; sus colores
  pasan a tokens Intent UI (`var(--color-primary)` y
  `var(--color-primary-foreground)` o equivalente legible). El nombre `midubot`
  mantiene `translate="no"`.
- Red/registry disponible; instalar con el runner del repo (`bunx --bun
  shadcn@4.24.1`). No leer archivos `.env*`.
- No se toca `public/images/midubot_banner.png` (banner del README) ni
  `apps/web/public/robots.txt`.

## Approaches considered

### Shell: Sidebar vs Navbar

- **Sidebar (elegido por el usuario)**: `SidebarProvider` + `Sidebar` +
  `SidebarInset`; navegación agrupada en el sidebar, header sticky con trigger,
  Sheet automático en móvil. Da el patrón de dashboard Intent UI y conserva
  espacio horizontal para tablas.
- Navbar: barra superior horizontal Intent UI, más cercana al shell anterior.
  Descartado por decisión del usuario.

### Ubicación de componentes: mantener `packages/ui` vs instalar en `apps/web`

- **Mantener `packages/ui` (elegido)**: `components.json` en `packages/ui`,
  componentes generados en `src/components/ui/`. Conserva la capa compartida del
  monorepo y los imports `@midubot/ui/...`. Probado en seco: `shadcn add`
  escribe en `src/components/ui/` y reescribe imports a `@midubot/ui/...`.
- Instalar en `apps/web/src/components/ui` y borrar `packages/ui`: descartado
  porque cambia la arquitectura del monorepo sin necesidad.

### Tema y fuentes

- **Tema `@intentui/theme-default` (elegido)**: azul/zinc, tokens claros y
  oscuros, `className="dark"` en `<html>`, sin switcher. Encaja con el tema
  default de la documentación y con la consola nocturna actual.
- Otro tema de color (blue/sky/indigo/emerald/etc.): descartado para no elegir
  una paleta no pedida.
- Fuentes: instalar `@fontsource/inter` y `@fontsource/geist-mono` (pesos
  estáticos) para que `Inter` y `Geist Mono` del tema default estén disponibles
  sin red en runtime. Eliminar Onest autoalojada.

### Gráfico de actividad

- **Intent UI `BarChart` apilado (elegido)** con `type="stacked"`, configuración
  por tipo de acción y colores de tokens/chart. Sustituye las barras pixeladas
  propias. Se conserva el resumen con `<output>` y la tabla `sr-only` con los
  datos. La interacción antigua de seleccionar un día con botones desaparece;
  el test actual se adapta o sustituye por uno del nuevo resumen/tabla.
- Conservar barras propias restilizadas: descartado porque era un elemento
  característico del diseño viejo.

## Design

### Instalación y dependencias

1. Configurar `packages/ui/components.json`:
   - `tailwind.css`: `src/styles/globals.css`
   - `rsc: false`, `tsx: true`, `tailwind.config: ""`
   - `aliases`: `components`/`ui` → `@midubot/ui/components`, `lib` →
     `@midubot/ui/lib`, `hooks` → `@midubot/ui/hooks`, `utils` →
     `@midubot/ui/lib/utils`
   - `registries`: `{ "@intentui": "https://intentui.com/r/{name}" }`
2. Escribir `packages/ui/src/styles/globals.css` minimal:
   `@import "tailwindcss";` + `@source` para `apps/web` y `packages/ui`.
   Ejecutar `bunx --bun shadcn@4.24.1 add @intentui/theme-default` en
   `packages/ui` (no `init`: el detector de framework falla fuera de un
   framework soportado). Verifica que el CSS resulta con `@plugin
   "tailwindcss-react-aria-components"`, `@custom-variant dark`, `@theme
   inline`, `:root` y `.dark`, y conserva los `@source` (corrige la ruta
   relativa a `apps/` si hace falta para que Tailwind vea `apps/web/src`).
3. Añadir componentes con `bunx --bun shadcn@4.24.1 add @intentui/<item>` en
   `packages/ui`:
   - Base/superficies: `button`, `link`, `card`, `badge`, `heading`, `text`,
     `separator`, `description-list`, `skeleton`, `loader`, `note`,
     `toggle-group`, `native-select`, `toast`, `avatar`.
   - Layout: `sidebar`, `container`.
   - Formularios/búsqueda: `text-field`, `field`, `input`, `search-field`.
   - Colecciones: `menu`, `table`.
   - Overlays: `dialog`, `sheet`, `tooltip`.
   - Visualización: `bar-chart`.
   - `primitive` y `use-mobile` llegan como dependencias del registry.
4. El componente `toast` importa `@/components/theme-provider`. Crear
   `packages/ui/src/components/theme-provider.tsx` con la implementación oficial
   del starter TanStack Start de Intent UI (`ThemeProvider`, `useTheme`,
   `Theme`), y envolver la app con `defaultTheme="dark"` en `__root.tsx`.
   Verificar la ruta de import reescrita por el CLI.
5. Instalar `@fontsource/inter` y `@fontsource/geist-mono` en `apps/web` e
   importar pesos necesarios en `apps/web/src/index.css` (Inter 400/500/600/700;
   Geist Mono 400/500). `apps/web/src/index.css` solo importa
   `@midubot/ui/globals.css` y las fuentes; sin `.frame`, `.pass`, `.night`,
   `.evidence`, etc.
6. `packages/ui/package.json`: quitar `@base-ui/react` y
   `class-variance-authority`; conservar `cn`, `react`, `react-dom`, `sonner` y
   `lucide-react` si aún se usa, y dejar que el CLI añada las dependencias
   React Aria/Heroicons/tailwind-variants/tw-animate-css/recharts. Revisar
   dependencias que sobren tras migrar iconos.
7. Borrar:
   - `apps/web/src/components/topbar.tsx`, `mobile-nav.tsx`, `metric-strip.tsx`,
     `data-table.tsx`.
   - `apps/web/DESIGN.md`.
   - `apps/web/public/guardia.png`, `onest-latin.woff2`, `onest-LICENSE.txt`.
   - Primitivos viejos de `packages/ui/src/components/` (`badge`, `button`,
     `dialog`, `input`, `label`, `menu`, `skeleton`, `sonner`, `textarea`,
     `tooltip`) y `packages/ui/src/lib/utils.ts` antiguo (dejar un
     `cn` simple reexportado de `cn` para componentes de app).
8. Actualizar `PRODUCT.md` solo en las líneas de stack
   técnico/restricción de rediseño que citan `@base-ui/react`/identidad
   anterior, sin tocar requisitos funcionales. `README.md`: ajustar la
   descripción de `packages/ui` si menciona shadcn.

### Tema, tipografía y tokens

- Usar solo tokens semánticos Intent UI: `background`, `foreground`, `card`,
  `muted`, `muted-foreground`, `primary`, `primary-foreground`, `secondary`,
  `accent`, `border`, `input`, `ring`, `overlay`, `success`, `warning`,
  `danger`, `info`, `sidebar`, `navbar`, `chart-1..5`.
- `html`: `lang="es"`, `className="dark"`, `color-scheme: dark`; sin fuentes
  Onest ni `theme-color` `#141426` (actualizar/eliminar).
- Tipografía: `font-sans` para toda la UI; `font-mono` solo IDs, hashes, JSON,
  celdas técnicas, como ya hacía la consola.
- Iconografía: componentes Intent UI ya usan Heroicons (`@heroicons/react`).
  Migrar los iconos de la app de Lucide a Heroicons equivalentes para una sola
  familia visual; comprobar que todos los iconos existan y que los controles
  icon-only conserven `aria-label`.
- El foco visible lo aportan las clases de los componentes Intent UI
  (`focus-visible:ring-*`); mantener foco visible global razonable en el shell y
  no eliminar el skip link.

### Logo

- `BrandMark` conserva la rejilla 12×14 y `shapeRendering="crispEdges"`.
  Sustituir `fill="var(--color-accent)"` / `var(--color-accent-soft)` por tokens
  del tema nuevo (exterior `var(--color-primary)`, núcleo
  `var(--color-primary-foreground)` o contraste equivalente). Quitar estilos
  `.brand-mark` viejos.
- `BrandLockup`: mantiene `translate="no"`, icono + texto `midubot`, ahora con
  tipografía/pesos del tema (`font-sans`, `font-semibold`, tracking moderado).

### Shell y navegación

- `AppShell` (`apps/web/src/components/app-shell.tsx`):
  - `GuildProvider` → `SidebarProvider` (abierto por defecto) →
    `AppSidebar` + `SidebarInset`.
  - Mantener skip link ("Saltar al contenido") con `buttonStyles`/clases
    accesibles y foco a `main` en cambio de ruta; `SidebarInset` con
    `tabIndex={-1}`/ref o `main` interior.
  - Contenido dentro de `Container`/wrapper con padding y `max-w` Intent UI
    (`SidebarInset` + `<div className="mx-auto w-full max-w-7xl px-4 py-6 ...">`
    o `Container`).
- `AppSidebar` nuevo (`apps/web/src/components/app-sidebar.tsx`):
  - `Sidebar collapsible="dock"` con `SidebarRail`, `intent="default"`.
  - `SidebarHeader`: `BrandLockup` enlazado a `/`; usar `SidebarLabel`/clase
    que se oculte al colapsar.
  - `SidebarContent` + `SidebarSectionGroup`/`SidebarSection`: enlaces de las 6
    vistas con iconos Heroicons y `SidebarLabel`; estado activo con
    `isCurrent` (`aria-current="page"`); `tooltip` por item para modo dock.
  - `SidebarFooter`: menú de usuario Intent UI (Avatar/iniciales, nombre y
    correo, `SystemStatus`, `Cerrar sesión` con `intent="danger"`). Mantener
    `authClient.signOut`, limpieza de query client, toast y navegación a
    `/login`.
- `SidebarNav isSticky` dentro de `SidebarInset`:
  - `SidebarTrigger` para colapsar/dock en escritorio y abrir Sheet en móvil
    (el Sheet móvil ya lo renderiza `Sidebar`).
  - A la derecha (o junto al trigger): `GuildSwitcher` reescrito con
    `MenuTrigger` + `Button` + `Menu` Intent UI; mantener búsqueda/listado de
    servidores, check activo, skeleton/error y `setGuildId`.
- Navegación SPA: conservar TanStack Router (`Link`/`useNavigate`) para cambios
  de ruta y search params; estilizar enlaces con clases/estilos de Intent UI o
  usar `onPress`/`navigate` en componentes que rendericen su propio `Link`.
  No provocar recargas completas ni perder type-safety de rutas/search.
- Mobile: sin lógica manual de `MobileNav`; el `Sidebar` de Intent UI abre un
  `Sheet` con los mismos items y el `SidebarTrigger`.

### Vistas

#### `/login`

- `main` centrado `min-h-svh bg-background`, `Card` de `max-w-sm` con
  `CardHeader` (BrandLockup, título "Consola de moderación"), `CardContent` con
  `SignInForm`, footer con icono ShieldCheck y texto "Solo para el equipo de
  moderación".
- `SignInForm` con `TextField`, `Label`, `Input`, `FieldError`, `Note
  intent="danger"` para error de auth, `Button` primario `pending`/`isPending`
  con `Loader` o spinner, mostrar/ocultar contraseña con `Button intent="plain"
  size="sq-sm"`, mantener TanStack Form + zod y `onSubmitInvalid` foco.

#### `/` Resumen

- `PageHeader`: `Heading` + `Text`/description + meta; `Button intent="outline"
  size="sm"` para actualizar (con `isPending`/spinner).
- Grid responsive (`grid gap-6 xl:grid-cols-2` o similar):
  - **Casos pendientes**: `Card` con número grande (total ai+job), descripción y
    `Button`/enlace primario a `/cases` con search `source`, `status: pending`;
    dos bloques/enlaces para `ai-mod` y `job-guard` con conteo y Badge/icono.
  - **Actividad de moderación**: `Card` con `CardHeader` título + link a
    `/activity`, `ActivityChart` Intent UI (`BarChart` apilado de 14 días por
    tipo de acción, config colors; resumen `<output>` y tabla `sr-only`). Si no
    hay acciones, `EmptyState` existente adaptado con `Text`/`Note`.
  - **Últimos casos abiertos**: Card/lista con `Badge` de etiqueta, fuente,
    confianza, contenido, ID y enlace/búsqueda; mantener `<details>` o
    `Disclosure`/`Card` expandible accesible con acción.
  - **Actividad reciente**: lista con Badge por tipo, ID mono, fecha y motivo;
    estado vacío.
- Segunda fila/grid: 4 `Card` de métricas (resueltos, acciones 7d, imágenes,
  chat IA) con `CardHeader`/`CardTitle`/valor/descripción, en lugar del
  `MetricStrip` horizontal; `Card` "Estado del bot" con `DescriptionList` y
  `IdValue`/`IdChip` reestilizados.

#### `/cases`

- `PageHeader` con `SearchField` Intent UI (`SearchField` + `SearchInput`;
  `value`/`onChange` conectados a `useUrlSearch`, label sr-only/aria-label).
- `ToggleGroup` (selectionMode single, size sm/md) para fuente y estado, con
  conteos (mostrar número formateado en `Text`/Badge). Reemplaza
  `SegmentControl`.
- Lista de casos: `Card` por caso o `Table`; mantener badges de etiqueta y
  resolución, confianza, contenido truncado, ID mono, fecha, acción y botón
  "Ver caso #{id}". En móvil las tarjetas apilan; en escritorio grid/columna.
  `aria-busy` mientras `isFetching`.
- `CaseDetailDialog` con `Dialog` controlado (`isOpen={item !== null}`,
  `onOpenChange`), `DialogHeader` title/description, `DialogBody` con Badges,
  contenido en `Note`/`pre` estilizado con tokens, motivo **Motivo**,
  `DescriptionList` de detalles, `IdValue`/CopyButton. Ancho `size="2xl"`/`3xl`.
- Paginación: componente local con `Button`/`Text` Intent UI manteniendo
  "Anterior", "Siguiente", conteo y estado deshabilitado.

#### `/activity`

- `ToggleGroup` Acciones/Notas con conteos; `NativeSelect` + `Label`/`Field`
  para filtrar tipo de acción (opciones dinámicas del breakdown, conservar el
  tipo fuera del breakdown si existe).
- Lista de acciones: `Card`/lista con Badge de tipo, fecha, motivo, IDs mono,
  botón "Ver detalle"; lista de notas en grid de `Card` con icono Heroicon,
  contenido, autor y fecha. Mantener `aria-busy`, paginación, estados vacíos y
  búsqueda.
- `ActionDetailDialog` con Dialog Intent UI, `DescriptionList`, `IdValue`,
  `detail` JSON en bloque mono con tokens, estado vacío de detalle.

#### `/images`

- `PageHeader` con `SearchField` y meta de cobertura.
- Galería: `<ul className="grid ...">` de `Card` por imagen (`CardContent`
  compacto) con `ImagePreview` en aspect 4:3, nombre, `#id`, dimensiones,
  fecha y estado de huella (`Badge` success/warning o punto + texto). Hover con
  ring/focus visible; click abre detalle.
- `ImagesSkeleton`: `Skeleton` Intent UI en grid, sin clases `.gallery`.
- `ImageDetailDialog`: Dialog `size="3xl"`; columna imagen + URL con
  `CopyButton`/`Button intent="plain"` y enlace externo; columna huellas con
  `BitGrid`/`ColorSignature` (misma lógica, tokens nuevos: `bg-muted`,
  `bg-secondary`, `text-primary`, `border`), valores almacenados en mono con
  botones copiar.
- Conservar lógica de `fingerprint.tsx` (`hashBits`, `colorSignatureCells`,
  fallback y estados de carga/error de imagen).

#### `/data`

- Layout `lg:grid-cols-[16rem_minmax(0,1fr)]` con Card/nav de tablas agrupadas
  (botones con `buttonStyles`/estado activo `aria-current`) y `NativeSelect`
  en móvil.
- Explorador: `Card` contenedor con título/descripción/key/total (Badge o
  `Text` mono) y tabla Intent UI `Table` dentro de `Card`:
  - `TableHeader` con columnas dinámicas + columna "Registro" (header de fila
    en la primera columna; para celdas dinámicas identificar una columna clave
    `id`/primera columna como `isRowHeader`).
  - `TableBody items={rows}` con `TableRow id={rowKey}`, `TableCell` mono
    (`null`, booleanos, números, strings truncados) y `Button intent="plain"
    size="xs/sm"` "Ver" con aria-label; `Table` ya aporta scroll horizontal.
  - Estado vacío con `EmptyState`/`Table` `renderEmptyState`; `Skeleton`/tabla
    skeleton en carga; `ErrorState` con `Note intent="danger"`.
- `RowDetailDialog`: Dialog controlado; `DialogHeader`, `DialogBody` con
  `<pre>` mono (`bg-muted`/`bg-secondary`, `rounded-lg`, `overflow-auto`,
  `whitespace-pre-wrap`, `break-words`), botón copiar JSON y `DialogFooter`
  opcional.
- Mantener query params `table`/`page`, `useValidPage`, refresco.

#### `/settings`

- Grid `lg:grid-cols-2` de `Card` (una por sección: Servidor, Moderación IA,
  Chat IA, Canales y permisos) con `CardHeader` icono Heroicon + título y
  `CardContent` con `DescriptionList` (`DescriptionTerm`/`DescriptionDetails`)
  para todos los campos existentes.
- `IdChip`/`IdList`/`TypedIdList` con `Badge intent="secondary"` o `Code`/`Text`
  mono (`font-mono`, `bg-muted`, `rounded`); `BoolLabel` con punto/Badge de
  estado success/muted. `EmptyNote` con `Text` muted o `Note`.
- Mantener secciones, etiquetas y textos actuales; estados de carga con
  `Skeleton` en Cards y error boundary.

### Componentes compartidos de `apps/web/src/components`

- `brand-mark.tsx`: logo actualizado, `BrandLockup`.
- `page-header.tsx`: `Heading`/`Text` Intent UI + contenedor de acciones.
- `search-field.tsx`: `SearchField`/`SearchInput` para búsqueda; `CopyButton`
  con `Button intent="plain" size="sq-sm"` y check/copia Heroicons.
- `definition-list.tsx`: `DescriptionList` + helpers `IdValue`, `IdChip`,
  `IdList`, `TypedIdList`, `BoolLabel` con tokens Intent UI.
- `state-views.tsx`: `LoadingBlock` (`Loader` o spinner Heroicons), `ErrorState`
  (`Note intent="danger"` + retry Button), `EmptyState` (Card/Text + icono +
  acción), `Pagination` (Button/Text), `TableSkeleton` (`Skeleton`).
- `segment-control.tsx`: wrapper de `ToggleGroup`/`ToggleGroupItem` manteniendo
  el API actual (`label`, `value`, `options`, `onChange`).
- `activity-chart.tsx`: wrapper de `BarChart` Intent UI + `<output>` resumen +
  tabla `sr-only`; mapear `daily.counts` a series por `breakdown` y configurar
  `config` con labels de `actionTypeLabel` y colores por tipo (tokens
  `chart-1..5`/semantic o hex de chart). Altura responsive con `useIsMobile`
  del hook Intent UI o `containerHeight` fijo; `isAnimationActive={false}`
  cuando `prefers-reduced-motion` si aplica.
- `system-status.tsx`: Badge/indicador con tokens success/muted.
- `fingerprint.tsx`: mantener lógica y restilizar contenedores/tokens Intent UI.
- `guild-boundary.tsx`, `guild-context.tsx`, `page-loader.tsx`: adaptar a
  `state-views`/Intent UI (`Loader`, BrandMark) sin lógica nueva.
- `sign-in-form.tsx`: Intent UI `TextField` + `Input` + `Label` + `FieldError` +
  `Note` + `Button`, manteniendo TanStack Form, zod, foco al primer inválido,
  mostrar/ocultar contraseña, toasts.
- `guild-switcher.tsx`, `user-menu.tsx`: Intent UI `MenuTrigger`/`Menu`/
  `MenuItem`/`MenuSection`/`MenuHeader`/`MenuSeparator` + `Button`/`Avatar`;
  conservar lógica de selección, sign out, initiales y formatos.
- `case-detail-dialog.tsx`, `action-detail-dialog.tsx`,
  `image-detail-dialog.tsx`: adaptar a `Dialog` Intent UI controlado y
  composición `DialogHeader`/`DialogBody`.
- `__root.tsx`: `ThemeProvider defaultTheme="dark"`, `<html lang="es"
  className="dark">`, `Toast` Intent UI en vez de `Toaster` propio, error root
  con Card/Note/Button Intent UI, meta description/title en español.

### Verificación y tests

- Ejecutar `bun install` si cambia el lockfile; comprobar `bun run check-types`,
  `bun run lint`, `bun run build`, `bun run test`.
- Tests actuales: mantener `use-url-search.test.jsx` y
  `use-valid-page.test.jsx`. Adaptar `activity-chart.test.jsx` al nuevo
  componente (resumen/tabla sr-only) o sustituirlo por un test de la lógica de
  datos del gráfico si Recharts/jsdom no coopera; no dejar un test rojo.
- Revisar manualmente (si el entorno tiene DB/env disponible) `/login`, `/`,
  `/cases`, `/activity`, `/images`, `/data`, `/settings`: navegación teclado,
  skip link, sidebar dock, Sheet móvil, diálogos, filtros, búsqueda URL,
  paginación, estados vacío/error/carga, modo oscuro, contraste y
  `prefers-reduced-motion`. Nunca leer `.env*`.
- Revisar `git diff` para asegurar que no quedan imports de
  `@midubot/ui/components/<viejo>`, `@base-ui/react`,
  `class-variance-authority`, `guardia.png`, Onest ni clases del diseño viejo.

## What's left to the builder

- Inspeccionar la fuente generada en `packages/ui/src/components/ui/` para
  confirmar APIs reales antes de escribir consumidores: `Dialog` controlado
  (`isOpen`/`onOpenChange`, cierre), `Menu` props (`placement`/`popover`),
  `Sidebar` (`SidebarItem`, `SidebarProvider`, `SidebarTrigger`,
  `SidebarInset`), `Table` dinámico (`items`, `isRowHeader`), `BarChart`
  (`config`, `type="stacked"`, colores), `Toast`/`ThemeProvider` import
  reescrito, `ToggleGroup` selection keys y `NativeSelect`.
- Resolver el adaptador de navegación TanStack Router ↔ Intent UI (`Link`,
  `SidebarItem`, `Button` con `onPress`) sin recargas completas y manteniendo
  search params tipados.
- Implementar el mapeo visual de cada vista según la sección anterior,
  reescribiendo los componentes de app y borrando los archivos listados.
- Ajustar rutas relativas de `@source` en `globals.css` para que Tailwind vea
  `apps/web/src` y `packages/ui/src`.
- Elegir alturas/columnas responsive concretas de `BarChart` y de las grillas
  según el espacio disponible, respetando el orden móvil y la legibilidad.
- Actualizar tests y `PRODUCT.md`/`README.md` según lo indicado.
- Verificar con los comandos del repo y corregir cualquier error de tipos,
  lint o build antes de pedir bump de versión.
