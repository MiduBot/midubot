---
name: Midubot
description: "Consola privada de moderación nocturna: credenciales perforadas, tinta violeta y señales de guardia."
colors:
  primary: "#b6a3ff"
  primary-hover: "#c9bcff"
  primary-foreground: "#1b1138"
  focus-ring: "#ddd6ff"
  accent: "#ff9969"
  accent-strong: "#ffb38b"
  accent-soft: "#4b2e32"
  danger: "#ff93aa"
  danger-soft: "#492337"
  success: "#68dfbd"
  success-soft: "#153935"
  warning: "#ffce83"
  warning-soft: "#453324"
  info: "#92ccff"
  info-soft: "#203551"
  background: "#10101e"
  surface: "#1b1b30"
  surface-strong: "#2b2b46"
  foreground: "#f5f4ff"
  muted-foreground: "#aeaeca"
  border: "#34344e"
  border-strong: "#666585"
  ink: "#141426"
  ink-raised: "#302852"
  ink-foreground: "#f5f4ff"
  ink-muted: "#bcbad8"
  overlay: "rgb(5 4 19 / 76%)"
typography:
  display:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 700
    lineHeight: 1.18
    letterSpacing: "-0.03em"
  heading:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.03em"
  metric:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  lead:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  micro:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Cascadia Code, JetBrains Mono, Menlo, Consolas, Liberation Mono, Onest, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  control: "0.6875rem"
  panel: "1.25rem"
  pass: "1.5rem"
spacing:
  1: "0.25rem"
  2: "0.5rem"
  3: "0.75rem"
  4: "1rem"
  5: "1.25rem"
  6: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    padding: "0 16px"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.surface-strong}"
  button-ghost:
    textColor: "{colors.primary}"
    rounded: "{rounded.control}"
    width: "32px"
    height: "32px"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    typography: "{typography.lead}"
    padding: "0 14px"
    height: "44px"
    width: "100%"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.panel}"
    typography: "{typography.body}"
    padding: "20px"
  badge-flame:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-strong}"
    rounded: "0.5rem"
    typography: "{typography.micro}"
    padding: "2px 8px"
  nav-item:
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.control}"
    typography: "{typography.meta}"
    padding: "0 12px"
    height: "40px"
  nav-item-active:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.primary-hover}"
  pass-pending:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pass}"
  pass-login:
    backgroundColor: "#19192d"
    textColor: "{colors.foreground}"
    rounded: "{rounded.pass}"
  activity-bar:
    backgroundColor: "{colors.border-strong}"
    rounded: "0.25rem 0.25rem 0 0"
---

# Design System: Midubot

## Overview

**Creative North Star: "El Pase de la Guardia Nocturna"**

Midubot es una credencial perforada para el turno de moderación: el pase de hackatón se vuelve objeto de guardia, con tinta nocturna, lavanda y albaricoque. La consola se abre a la intemperie de una torre de vigilancia dibujada en píxeles; dentro, cada vista se lee como una hoja operativa troquelada, no como un panel administrativo.

El sistema traduce la cola de trabajo en geometría: la credencial de pendientes ocupa la izquierda, la actividad de catorce días la derecha, y las costuras punteadas marcan dónde se corta o se firma cada pieza. Onest mantiene una sola voz legible en español; IDs, hashes y JSON cambian a la pila mono solo cuando hay evidencia técnica que copiar.

La barra lateral y la cuadrícula de contadores desaparecen. La navegación es horizontal en escritorio y un cajón lateral en móvil; el mundo sigue siendo oscuro, táctil y nítido, con la llama de `BrandMark` y la ilustración `/guardia.png` como únicos habitantes pictóricos.

**Key Characteristics:**

- Tinta nocturna (`#10101e`) por defecto, con capas de superficie violeta y bordes de 1px.
- Lavanda para acción y foco; albaricoque para la llama y las señales cálidas.
- Credenciales troqueladas `.pass` con costura punteada y recorte radial de 8px.
- Onest en toda la consola; mono solo para IDs, hashes, JSON y celdas de datos.
- Gráfico de actividad de 14 días en bloques apilados, seleccionable y con tabla accesible.
- Ilustración original de guardia en píxeles y llama `BrandMark` de 12×14 con `shape-rendering: crispEdges`.

## Colors

Paleta nocturna de tinta, lavanda y albaricoque definida en `packages/ui/src/styles/globals.css`; los colores de estado se reservan a estados y nunca decoran superficies grandes.

### Primary

- **Lavanda de acción** (`#b6a3ff`): relleno de la acción principal, enlaces, iconos activos y texto de foco; siempre con texto oscuro encima.
- **Lavanda encendida** (`#c9bcff`): hover del botón primario, texto de navegación activa, valores de métricas y enlaces de registro.
- **Tinta violácea** (`#1b1138`): texto sobre relleno lavanda y color de selección de texto.
- **Anillo lavanda** (`#ddd6ff`): contorno global `focus-visible` de 2px con offset de 2px.

### Secondary

- **Llama albaricoque** (`#ff9969`): relleno exterior del `BrandMark` y barra de acción `puff`; no se usa para cuerpos de texto.
- **Melocotón claro** (`#ffb38b`): texto de insignias `flame` sobre brasa.
- **Brasa de albaricoque** (`#4b2e32`): fondo de insignias `flame`; el `BrandMark` lo sobrescribe localmente con `#fff0ba` para el núcleo de la llama.

### Tertiary

- **Rosa de alerta** (`#ff93aa`): texto de error, borde `aria-invalid`, acciones destructivas y barra `line_filter`.
- **Rosa profundo** (`#492337`): fondo de alertas, errores y hover destructivo.
- **Menta de guardia** (`#68dfbd`): texto de éxito, indicador de instancia activa, barra `link_newcomer` y estado de huella completa.
- **Menta profundo** (`#153935`): fondo de insignias y estados de éxito.
- **Ámbar de aviso** (`#ffce83`): texto de advertencia, prompts pendientes, barra `link_cooldown` y huella parcial.
- **Ámbar profundo** (`#453324`): fondo de insignias y avisos de advertencia.
- **Cielo de información** (`#92ccff`): texto informativo, barra `report_quorum` y resolución corregida.
- **Cielo profundo** (`#203551`): fondo de insignias informativas.

### Neutral

- **Noche de tinta** (`#10101e`): fondo de página, pozos de campos y fondo de la escena nocturna.
- **Superficie de guardia** (`#1b1b30`): paneles `.panel`, credenciales `.pass`, menús y tarjetas.
- **Superficie elevada** (`#2b2b46`): hover de superficies, cabeceras de tabla, esqueletos e insignias neutras.
- **Luz de consola** (`#f5f4ff`): texto principal, títulos y texto sobre tinta.
- **Lavanda grisácea** (`#aeaeca`): texto secundario, descripciones, placeholders y navegación inactiva.
- **Costura de tinta** (`#34344e`): borde sólido de 1px y separadores por defecto.
- **Costura fuerte** (`#666585`): borde de campos, costuras discontinuas destacadas y pulgar de scrollbar.
- **Tinta de cabecera** (`#141426`): topbar, cabeceras de diálogo, cabeceras de sección de configuración y fondos de tooltip/evidencia.
- **Violeta seleccionado** (`#302852`): navegación activa, día seleccionado del gráfico, segmento activo y hover de acciones fantasma.
- **Luz sobre tinta** (`#f5f4ff`): texto de tooltips sobre `ink`.
- **Lavanda apagada** (`#bcbad8`): encabezados de tabla, metadatos de detalle y leyendas del gráfico.
- **Velo nocturno** (`rgb(5 4 19 / 76%)`): fondo de diálogos modales; no se combina con blur decorativo.

### Named Rules

**The Ink-Over-Paper Rule.** El fondo es tinta nocturna (`#10101e`), nunca blanco ni gris; las superficies suben en pasos de tinta y violeta (`surface`, `surface-strong`, `ink-raised`) y se separan con bordes de 1px. Prueba: una superficie nueva debe seguir siendo oscura y violácea, nunca un blanco tintado.

**The Signal Budget Rule.** Lavanda es acción y foco; albaricoque es la llama de marca; `danger`, `success`, `warning` e `info` se reservan a estados y tipos de acción. Prueba: si un bloque pide atención y no es acción ni estado, quita color y usa `ink-muted` o `border-strong`.

## Typography

**Display / Body / Label-Mono Fonts:** Onest (variable 100–900, autoalojada en `/onest-latin.woff2`) es la voz única de la consola, desde el logotipo hasta las tablas. La pila mono (`ui-monospace, SFMono-Regular, Cascadia Code, JetBrains Mono, Menlo, Consolas, Liberation Mono, Onest, monospace`) aparece solo en IDs, hashes, JSON y celdas técnicas.

### Hierarchy

- **Display** (700, 3rem / 1, `-0.025em`; 3.75rem desde `sm`): único contador grande de casos pendientes en la credencial.
- **Title** (700, 2rem / 1.18, `-0.03em`; 1.625rem / 1.25 en móvil): H1 de cada vista; `text-wrap: balance` y tope de 2rem.
- **Heading** (600, 1.125rem / 1.35, `-0.03em`): encabezados de sección, títulos de diálogo y cabeceras de configuración.
- **Metric** (600, 1.625rem / 1.15, `-0.025em`, `tabular-nums`): cifras del `MetricStrip` en resumen.
- **Lead** (400, 1rem / 1.5; 600 si encabeza sección): texto base de campos en móvil y título de sección en pantallas estrechas.
- **Body** (400, 0.875rem / 1.5): texto raíz de la consola, mensajes, filtros y filas.
- **Meta** (400, 0.8125rem / 1.5; 500–600 en botones y rótulos): descripciones, controles, etiquetas de detalle y celdas de tabla.
- **Micro** (400, 0.75rem / 1.5; 500 en insignias y 600 en rótulos de detalle): fechas, IDs, horas, leyendas y metadatos densos.
- **Mono** (400, 0.75rem / 1.5): IDs de Discord, hashes perceptuales, JSON, firmas y celdas de base de datos; siempre con `tabular-nums` cuando hay cifras.

### Named Rules

**The One Voice Rule.** Onest lleva toda la voz, del logotipo a las tablas; la mono solo aparece en IDs, hashes, JSON y celdas de base de datos. Prueba: si un dato se copia como evidencia técnica, va en mono; si no, va en Onest.

**The Quiet Heading Rule.** Los títulos de vista se quedan en 2rem (1.625rem en móvil) y las secciones en 1.125rem; solo el contador de pendientes sube a 3rem/3.75rem. Prueba: si dos encabezados compiten por tamaño, reduce el de sección.

## Layout

El marco `.frame` mide `min(100%, 84rem)`, centra con margen automático y aplica `padding-inline: clamp(1rem, 3vw, 2.75rem)`; el `main` añade `pt-6 pb-12` y `sm:pt-9`. La topbar pegajosa mide 64px (`h-16`) y 76px desde `lg` (`h-19`), sobre `bg-ink` con borde inferior de 1px. La navegación es horizontal desde `lg` (64rem/1024px); por debajo se abre como cajón izquierdo.

La grilla `.overview` usa una columna con gap de 24px; desde 56rem (896px) pasa a `minmax(0, 5fr) minmax(0, 7fr)` con `row-gap` de 32px. El orden DOM mantiene credencial de pendientes, actividad de 14 días, últimos casos abiertos y actividad reciente; la segunda grilla alinea `MetricStrip` y estado del bot con el mismo patrón. En móvil, la credencial corta y el gráfico quedan antes que las listas.

Las vistas de datos usan grillas propias: casos `md:grid-cols-[10rem_minmax(0,1fr)_11rem]`, actividad `md:grid-cols-[12rem_1fr_auto]`, base de datos `lg:grid-cols-[16rem_minmax(0,1fr)]` y configuración `lg:grid-cols-2`, todas con gap de 24px. El ritmo de espacio parte de 4px y reutiliza pasos de 8, 12, 16, 20 y 24px; los paneles respiran 20px y 24px desde `sm`. La galería usa `repeat(auto-fill, minmax(min(100%, 13rem), 1fr))` con gaps de 28px/20px y dos columnas entre 22rem y 30rem. Las tablas anchas se desplazan dentro del panel (`min-w-[720px]` o `min-w-[760px]`).

Los cortes Tailwind usados son `sm` 40rem (640px), `md` 48rem (768px), `lg` 64rem (1024px) y `xl` 80rem (1280px); se suman cortes propios de 56rem, 24rem y 22–30rem, además de orientación retrato (`max-aspect-ratio: 1 / 1`) y altura corta (`< 43rem`). El cajón móvil mide `min(320px, 90vw)`, y el login centra un pase de `max-w-[26.5rem]` (424px).

### Named Rules

**The First-Screen Queue Rule.** En `/` la credencial de pendientes y el gráfico de 14 días se leen sin scroll: en móvil van primero y apilados; desde 56rem comparten fila 5fr/7fr. Prueba: si una métrica desplaza el gráfico o la cola por debajo de las primeras acciones en móvil, vuelve al orden de una columna.

**The Watch-Frame Rule.** El ancho útil se topa en 84rem con padding lateral fluido de 16px a 44px; ninguna vista rompe el marco. Prueba: si una tabla ancha necesita más espacio, desplázala dentro de `.panel` (`overflow-x-auto`), no ensanches `.frame`.

## Elevation & Depth

Las superficies de página son planas y se ordenan por tono: `background` (`#10101e`) → `surface` (`#1b1b30`) → `surface-strong` (`#2b2b46`) → `ink` (`#141426`) / `ink-raised` (`#302852`), siempre con borde de 1px. Los paneles estáticos no llevan sombra; la profundidad aparece solo en capas flotantes, en el pase de login enmascarado y en las costuras internas.

**Shadow Vocabulary**

- `--shadow-popup` (`0 18px 56px -14px rgb(3 2 18 / 68%)`): diálogos centrados y laterales, menús y tooltips.
- `.login-frame` (`drop-shadow(0 20px 40px rgb(7 5 29 / 48%))`): sombra aplicada al contenedor del pase de login para seguir el troquel y la perforación.
- `.login-pass` (`inset 0 0 0 1px #b4affb4d, inset 0 2px 0 #dbcbff1c`): hairline interior y brillo superior del pase de login.
- `.pending-pass` (`inset 0 0 0 1px #34344e`): hairline estructural de la credencial de pendientes.

### Named Rules

**The Night-Shadow Rule.** Solo las capas flotantes proyectan sombra (`--shadow-popup`); las superficies de página se separan por tono y borde de 1px, nunca por sombra difusa. Prueba: si un panel estático lleva sombra, quítala y sube un paso de tinta o añade `border`.

**The Cutout Shadow Rule.** La credencial de login usa `drop-shadow` en el contenedor para que la sombra siga el troquel y la perforación; nunca añadas una sombra rectangular al `.pass` enmascarado. Prueba: si la sombra no dibuja los recortes laterales, muévela al frame exterior.

## Shapes

Los controles usan `rounded-control` (0.6875rem/11px) y los paneles `rounded-panel` (1.25rem/20px); las credenciales `.pass` usan 1.5rem (24px) y se recortan con dos muescas radiales de 8px (`--cut`). Los elementos auxiliares recurren a radios de 8px (`rounded-lg`) en insignias, 12–16px en menús y miniaturas, y círculos completos (`rounded-full`) para avatar, cierre y puntos de estado.

El pase se construye con `mask: radial-gradient(circle at left var(--seam), transparent var(--cut), black calc(var(--cut) + 1px)), radial-gradient(circle at right var(--seam), transparent var(--cut), black calc(var(--cut) + 1px)); mask-composite: intersect`. La costura `.pass-seam` mide 1px, deja márgenes de `calc(var(--cut) + 0.5rem)` y dibuja guiones de 5px separados por 5px en `#a09bc35c`: `repeating-linear-gradient(to right, #a09bc35c 0 5px, transparent 5px 10px)`. En login `--seam` es `8.75rem` (6rem en retrato corto); en pendientes es `calc(100% - var(--stub-height))` con stub de 4.5rem (3.25rem bajo 24rem).

El `BrandMark` conserva la llama/gota geométrica original en una rejilla de 12×14 con `shape-rendering: crispEdges`: filas exteriores en `accent` (`#ff9969`) y núcleo en `accent-soft`, que `.brand-mark` sobrescribe a `#fff0ba`. `/guardia.png` se muestra sin suavizado (`image-rendering: pixelated`) como panorama de login y como escena invertida y desvanecida tras la credencial de pendientes.

Los bordes son de 1px en `border`, `border-strong` o `border-dashed` según la costura; el foco global es `outline: 2px solid #ddd6ff; outline-offset: 2px`. El foco de gráficos y elementos sobre tinta respeta el mismo grosor.

### Named Rules

**The Perforated Credential Rule.** Toda credencial `.pass` lleva troquel doble de 8px en los bordes y una costura punteada de 1px; `--seam` decide dónde cae la perforación (8.75rem en login, `100% - 4.5rem` en pendientes). Prueba: si una superficie parece una tarjeta genérica, no es un pase: usa `.panel` o añade troquel, costura y recorte.

**The Crisp Pixel Rule.** La ilustración `/guardia.png`, el `BrandMark` 12×14 y las barras de actividad se dibujan en píxeles nítidos (`image-rendering: pixelated`, `shape-rendering: crispEdges`, máscara de bloques de 6px con surcos de 2px); nunca se suavizan ni se sustituyen por iconos vectoriales. Prueba: si un gráfico nuevo no tiene bloques o el logo pierde su rejilla, vuelve al original.

## Components

### Buttons

**Carácter:** acciones breves de guardia, sin adornos; el color y el borde indican jerarquía.

Todos los botones usan `rounded-control` (11px), `text-meta` (13px), peso 600, gap de 8px, iconos Lucide de 16px por defecto y transición de color de 150ms con `--ease-snappy` (`cubic-bezier(0.23, 1, 0.32, 1)`). En `:hover` cambian de relleno o borde; en `:active` bajan 1px (`translate-y-px`); en `:disabled` pierden opacidad al 50% y eventos de puntero; el foco visible es el anillo global de 2px.

- **Primary (`default`):** fondo `primary` (`#b6a3ff`), texto `primary-foreground` (`#1b1138`), hover `primary-hover` (`#c9bcff`) e `inset-ring` blanco al 20%. Tamaños: `sm` 36px de alto × `14px` horizontal, `default` 40px × `16px`, `lg` 48px × `20px` con texto de 14px; en punteros gruesos los altos mínimos suben a 40–44px.
- **Outline:** borde `border`, fondo `surface`, texto `foreground`; hover con borde `border-strong` y fondo `surface-strong`. Es el botón de `Actualizar` y de reintentos.
- **Ghost:** texto `primary`, hover `ink-raised` + `primary-hover`; usado en iconos de copia (`icon-sm` 32px) y acciones de tabla.
- **Destructive:** texto `danger`, hover `danger-soft`; se usa en “Cerrar sesión”.
- **Link:** texto `primary`, subrayado al hover con offset de 4px.

### Inputs and Fields

**Carácter:** pozos oscuros con borde fuerte, listos para buscar o autenticarse sin ruido.

`Input` mide 44px de alto (`h-11`), `rounded-control`, borde de 1px `border-strong`, fondo `background`, texto `foreground`, `px-3.5`, 16px en móvil y `text-body` (14px) desde `sm`; placeholder `muted-foreground`. Hover cambia el borde a `muted-foreground`; foco cambia a `primary` y añade `ring-3` en `primary/25`; `aria-invalid` pinta el borde `danger`; deshabilitado pasa a fondo `surface`, opacidad 60% y cursor no permitido. `Textarea` comparte todo y añade `min-h-24` (96px), `py-3` y `resize-y`.

`SearchField` antepone un icono de lupa a 16px, fuerza `bg-surface` y `pl-10`, y mide `w-76` (304px) desde `sm`. El selector nativo `.select-field` mide 44px, usa `rounded-control`, borde `border-strong`, fondo `surface`, texto `foreground` y `padding-inline: 0.75rem`. En login, los campos miden 48px (`h-12`), llevan `pl-11` para el icono de correo o candado y el botón de mostrar contraseña ocupa 40px a la derecha. Las etiquetas usan `text-meta` con peso 500; los mensajes de error, `text-meta` en `danger`; el error de autenticación es un bloque `role="alert"` con fondo `danger-soft`, `rounded-control`, `p-3` y texto `danger`.

### Badges and Chips

**Carácter:** señales compactas de estado y tipo, con punto de color y texto.

`Badge` usa `text-micro` (12px), peso 500, `rounded-lg` (8px), `px-2 py-0.5`, gap de 6px y un punto de 6px (`size-1.5`) en `currentColor`; admite salto de línea. Tonos: `neutral` (`surface-strong` / `ink-muted`), `ink` (`ink-raised` / `primary-hover`), `flame` (`accent-soft` / `accent-strong`), `danger` (`danger-soft` / `danger`), `success` (`success-soft` / `success`), `warning` (`warning-soft` / `warning`), `info` (`info-soft` / `info`). Los IDs copiables usan `IdChip`: fondo `ink`, texto `text-micro` mono, `rounded-md`, `px-2 py-1`; los indicadores de estado son puntos de 8px (`size-2`) en `success` o `border-strong`. Los botones de filtro usan `SegmentControl`: contenedor `bg-ink rounded-2xl p-1`, opción activa `bg-ink-raised text-primary-hover` con `inset-ring` de `primary/40`, opción inactiva `muted-foreground` con hover `surface-strong`.

### Panels and Lists

**Carácter:** hojas operativas planas, divididas por costuras de 1px, sin sombra ambiental.

`.panel` usa fondo `surface`, borde de 1px `border`, radio `rounded-panel` (20px) y `min-width: 0`; las listas internas se separan con `divide-y` en `border`. Las filas de caso `.case-row` usan padding `16px` (24px horizontal desde `sm`), grilla de tres columnas desde `md` (`10rem / 1fr / 11rem`), y en hover o `focus-within` cambian borde a `primary` y fondo a `ink-raised`; `.case-stub` lleva borde discontinuo superior en móvil y lateral izquierdo de 1.5rem desde `md`. Las filas de actividad tienen padding `16px`/`24px` y hover `surface-strong/60`. `Settings` agrupa cada sección en un panel con cabecera `bg-ink`, borde inferior discontinuo y `rounded-t-panel`. `DefinitionList` divide filas con padding vertical de 12px y, desde 24rem de contenedor, dos columnas (`minmax(8rem, 32%) 1fr`); `MetricStrip` divide sus métricas en un panel con `px-6` y valores `text-metric` en `primary-hover`.

### Navigation, Guild and Account

**Carácter:** una barra de turno horizontal; el servidor y la cuenta viven a la derecha como controles de credencial.

La topbar fija (`sticky top-0 z-30`) usa `bg-ink`, borde inferior `border` y alturas de 64px (`h-16`) / 76px (`lg:h-19`). `AppNav` es una fila de enlaces de 40px de alto (`lg`), radio `rounded-control`, padding horizontal 10–12px, texto `text-meta`, icono Lucide de 18px solo en móvil/xl; el enlace activo (`aria-current="page"`) lleva `bg-ink-raised` y texto `primary-hover`, el inactivo `muted-foreground` con hover `surface-strong` y texto `foreground`. Bajo `lg`, un botón `ghost` abre `MobileNav`, un diálogo lateral de `min(320px, 90vw)` con el `BrandLockup`, enlaces de 48px de alto y `/guardia.png` a pie. El `GuildSwitcher` es un botón de 40px (`rounded-control`, `bg-surface`, borde `border`, `px-3`) con icono `ServerIcon` en `primary` y un menú de servidores; `UserMenu` es un avatar circular de 40px en `primary-hover` con iniciales, hover `primary`, y un menú con estado del bot y “Cerrar sesión”. El enlace `Saltar al contenido` es visible al foco; al cambiar de ruta, el foco pasa a `main` (`tabIndex={-1}`).

### Pending Pass

**Carácter:** la credencial protagonista del turno; concentra la cola pendiente sobre la torre de vigilancia.

`PendingPass` es un `<section>` con `.pass.pending-pass`: radio de 24px, fondo `surface`, doble muesca radial de 8px en `--seam: calc(100% - 4.5rem)` y hairline `inset 0 0 0 1px #34344e`. La escena `.pending-scene` usa `/guardia.png` invertida al 41% con un degradado de tinta (`#1b1b30` a transparente) y padding `16px` (`20px` desde 24rem, `28px` desde `sm`); dentro van el título `text-heading`, el contador `display` (`text-5xl` → `sm:text-6xl`), tabular, y el CTA primario de 40px. La costura `.pass-seam` separa el stub inferior de 72px (`min-h-[var(--stub-height)]`, 52px bajo 24rem), una grilla de dos columnas con enlaces `Moderación IA` y `Job guard`, `min-h-11`, cifras en `primary-hover` y hover `surface-strong`. El foco visible de los enlaces usa el anillo global.

### Login Pass

**Carácter:** un pase de acceso solitario sobre el panorama nocturno; la única pantalla sin topbar.

`/login` es un `<main>` `.night` de `min-h-svh` centrado: `/guardia.png` cubre el fondo con `image-rendering: pixelated`, y en retrato el arte sube al 130% del ancho con un degradado a tinta y `padding-block: clamp(2rem, 100svh - 34rem, 56vw) 2rem` (variante corta `< 43rem`: `max(6rem, 100svh - 28rem)`). `.login-frame` de `max-w-[26.5rem]` lleva el `drop-shadow`; `.pass.login-pass` usa fondo `#19192d`, `--seam: 8.75rem` (6rem en retrato corto), radio de 24px, máscara de doble muesca y brillo interior `inset 0 0 0 1px #b4affb4d, inset 0 2px 0 #dbcbff1c`. La cabecera ocupa la altura `--seam`, centra el `BrandLockup` de 34px y el subtítulo `Consola de moderación` en `ink-muted`; la costura punteada separa el cuerpo (`px-6 pt-7 pb-8 sm:px-9`). El formulario apila correo, contraseña, alerta de error y botón primario `lg` de ancho completo (48px, 15px de texto); al enviar muestra spinner y deshabilita el botón. Un pie centrado con icono `ShieldCheck` recuerda “Solo para el equipo de moderación”.

### Activity Chart

**Carácter:** catorce columnas de bloques apilados que se pulsan como días de guardia, no una línea ni un sparkline.

`ActivityChart` se monta en un contenedor `@container`; la grilla de días usa 7 columnas en contenedores estrechos y 14 columnas desde `21rem` (`repeat(14, minmax(0, 1fr))`), con altura de barra de 72px (`h-18`) que sube a 128px (`h-32`) desde `21rem`. Cada día es un `<button>` con `aria-pressed`, `title` completo y `min-w-0`; el estado base es `muted-foreground`, hover `surface-strong`, seleccionado `aria-pressed:bg-ink-raised` y texto `foreground`. La cifra diaria va arriba en `text-micro` tabular; la barra mide `66.67%` con `max-width: 32px`, `rounded-t-sm`, fondo `border-strong`, `overflow-hidden` y `mask-image: repeating-linear-gradient(to top, black 0 6px, transparent 6px 8px)`; los segmentos apilados usan `primary` (`image_duplicate`), `success` (`link_newcomer`), `accent` (`puff`), `info` (`report_quorum`), `warning` (`link_cooldown`), `danger` (`line_filter`) o `muted-foreground` como reserva. El alto se calcula como `calc((100% - 1.5rem) * total / max)` y un día sin acciones mide 2px. Debajo, la leyenda usa puntos de 10px (`size-2.5 rounded-xs`) y cifras tabulares; arriba se muestra el total del periodo o del día elegido, con enlace “Ver periodo completo”. Desde `36rem` de contenedor se muestra la fecha corta completa; antes, solo el día de dos dígitos. El botón incluye contexto `sr-only` y existe una tabla `sr-only` con fecha, tipos y total. Solo bajo `prefers-reduced-motion: no-preference`, las barras revelan con `clip-path` en 340ms `steps(13)`; con movimiento reducido, la animación global baja a 0.01ms.

### Dialogs, Menus and Tooltips

**Carácter:** capas flotantes elevadas sobre el velo nocturno, con cabecera de tinta y costura discontinua.

`DialogContent` centra un `.panel` con `shadow-popup`, `max-w-2xl` (`max-w-3xl` en detalle de imagen), `max-h-[min(90dvh,880px)]`, ancho `calc(100vw - 24px)`, radio de 20px y transición de opacidad/escala de 200ms (`scale .97` a `.scale 1`) con `--ease-snappy`; el backdrop cubre la pantalla con `overlay` y fade de 200ms. La variante `left` ocupa `min(320px, 90vw)` con `inset-y-2 left-2` y se traslada horizontalmente 200ms. La cabecera usa `bg-ink`, borde inferior discontinuo, padding `20px` y `pr-16`, título `text-heading` semibold y descripción `text-meta` muted; el botón de cierre es un círculo de 36px `surface-strong` en `top-4 right-4`, hover `ink-raised` y texto `foreground`. El cuerpo tiene `p-5 sm:p-6`, scroll interno y `overscroll-contain`. Los menús (`MenuContent`) usan `bg-surface`, borde `border`, radio de 16px (`rounded-2xl`), `p-1.5`, `min-w-52` y `shadow-popup`; cada `MenuItem` mide al menos 40px, radio de control, `px-2 py-2`, resaltado `surface-strong`, destructivo `danger` sobre `danger-soft`, deshabilitado al 50%. Los tooltips usan `bg-ink`, radio de control, texto `text-micro` en `ink-foreground`, padding `12px 8px`, `shadow-popup` y transición de 150ms. Los bloques de evidencia (`pre.evidence`) usan fondo `ink`, radio de control, `p-4`, `white-space: pre-wrap`, `overflow-wrap: anywhere`, scroll con `overscroll-contain` y tope de altura en diálogos (`max-h-64`/`max-h-56`). Los rótulos `detail-label` usan `text-meta` peso 600 en `primary-hover`.

### Tables, Gallery and Fingerprints

**Carácter:** lectura forense densa, con IDs y hashes en mono y cabeceras de tabla diferenciadas.

`TableScroll` envuelve la tabla en `.panel overflow-x-auto`; la tabla usa `text-meta`, `border-separate`, `border-spacing-0` y mínimo de 720–760px. `Th` lleva `bg-surface-strong`, `text-ink-muted`, borde inferior `border`, `px-3 py-3.5`, peso 500 y padding lateral de 20px en extremos; `Td` usa padding `16px`, borde inferior `border`, texto `foreground`; las filas hacen hover/focus-within con `surface-strong/60`, y la columna “Registro” queda fija a la derecha con fondo `surface` y borde izquierdo. Las celdas técnicas (null, booleanos, números, strings truncados) usan `font-mono` y `text-micro`. En `/images`, `.gallery` es una grilla auto-fill de mínimo 13rem con gaps de 28px/20px; cada miniatura es un botón `rounded-2xl` con marco `ring-border` que pasa a `ring-primary` al hover, relación 4:3 y pie con nombre, ID, dimensiones, fecha y punto de huella (menta si completa, ámbar si parcial). En el detalle, las huellas `BitGrid` son rejillas de 8×8 con `gap-px`, fondo `surface-strong`, radio de 6px y bits activos `primary-hover` sobre `background`; `ColorSignature` pinta 16 celdas en 4×4 (`aspect-[2/1]`) con radio de control y separación de 1px; si faltan datos, se muestra el mosaico de firma o la etiqueta “Vista no disponible”.

### States and Feedback

**Carácter:** honestidad operativa; carga, vacío y error se distinguen por forma y color, no por adornos.

`LoadingBlock` es un `<output>` `min-h-40` centrado con spinner Lucide de 16px en `muted-foreground`; `Skeleton` usa `rounded-control`, `bg-surface-strong` y `animate-pulse` (opacidad decreciente en `TableSkeleton`). `EmptyState` centra icono `primary` de 18–20px, título `text-body` peso 500, descripción `text-meta` muted de hasta 64ch y acción opcional. `ErrorState` usa `role="alert"`, `rounded-panel`, fondo `danger-soft`, padding `20px 50px`, icono `AlertTriangle` en `danger`, título, explicación y botón outline `sm` de reintento. `Pagination` reparte conteo y botones `Anterior`/`Siguiente` outline `sm` con cifras tabulares; se deshabilitan en los extremos. Los avisos emergentes usan Sonner en tema oscuro con fondo `surface`, borde `border-strong`, texto `foreground`, radio de control y tipografía `text-meta`.

### Brand Mark and Guard Illustration

**Carácter:** los dos únicos habitantes pictóricos; pixel nítido sobre tinta.

`BrandMark` dibuja la llama/gota original en SVG `viewBox="0 0 12 14"` con `shape-rendering="crispEdges"`, `aria-hidden="true"` y relleno exterior `var(--color-accent)`; `.brand-mark` sobrescribe `--color-accent-soft` a `#fff0ba` para el núcleo. Se usa a 24px en topbar estrecha, 23px en `BrandLockup` (peso 800, `tracking-[-0.04em]`, gap `0.3em`), 34px en login y 32px en `PageLoader` con `animate-pulse`. `/guardia.png` es la ilustración original de guardia: fondo panorámico de login, escena invertida y atenuada de la credencial de pendientes, pie del cajón móvil (`rounded-xl`, píxel nítido) e imagen de la página 404 (600×360).

## Do's and Don'ts

### Do:

- **Do** usar Onest para toda la interfaz y reservar la pila mono a IDs, hashes, JSON y celdas de base de datos.
- **Do** mantener el fondo en tinta nocturna (`#10101e`) y separar superficies con tono y borde de 1px.
- **Do** usar lavanda (`#b6a3ff`) para acciones y foco, y albaricoque (`#ff9969`) solo en la llama, insignias `flame` y señales cálidas.
- **Do** conservar las credenciales `.pass` con troquel radial de 8px, costura punteada de 1px y radio de 1.5rem.
- **Do** mostrar pendientes y actividad de 14 días en el primer viewport, con el orden móvil credencial → gráfico → listas.
- **Do** mantener foco visible (`2px solid #ddd6ff`, offset 2px), objetivos táctiles de 44px en punteros gruesos y tabla `sr-only` en el gráfico.
- **Do** respetar `prefers-reduced-motion`: el sistema global reduce animaciones y transiciones a 0.01ms.
- **Do** usar iconos SVG de Lucide o el `BrandMark` propio, en un trazo consistente.

### Don't:

- **Don't** usar sombras difusas en paneles estáticos; solo `--shadow-popup` en capas flotantes y el `drop-shadow` de `.login-frame`.
- **Don't** usar el albaricoque como color de cuerpo de texto ni como fondo de áreas grandes.
- **Don't** reintroducir barra lateral de escritorio, cuadrícula de contadores ni tarjetas idénticas de icono+título+texto como estructura de página.
- **Don't** suavizar `/guardia.png`, `BrandMark` o las barras de actividad; conservar `image-rendering: pixelated`, `shape-rendering: crispEdges` y la máscara de bloques 6px/2px.
- **Don't** añadir vidrio esmerilado, gradientes de texto, kickers o eyebrows sobre encabezados, sombras duras desplazadas ni iconos Unicode o emoji en lugar de SVG.
- **Don't** cambiar la costura de un `.pass` a borde sólido ni aplicar sombra rectangular al pase enmascarado.
