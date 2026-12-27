# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Moderadores y administradores del servidor de Discord de midudev. Abren la consola en sesiones activas de moderación para triaje rápido de casos de IA, seguimiento de actividad reciente e incidentes en vivo, además de auditar imágenes duplicadas, tablas compartidas y configuración del bot.

## Product Purpose

Centralizar la supervisión y auditoría de Midubot —el bot de moderación de la comunidad midudev— en una consola privada y veloz. El éxito significa que un moderador entra durante un incidente o turno de revisión, identifica de inmediato qué casos de IA o acciones requieren atención, inspecciona evidencia forense (mensajes, IDs, fingerprints de imágenes, registros de base de datos) y verifica el estado operativo del bot sin fricción.

## Positioning

Consola operativa privada conectada directamente a la misma base de datos Turso que el bot de Discord de midudev: combina triaje de moderación IA (`ai-mod` y `job-guard`), auditoría de fingerprints perceptuales de imágenes duplicadas (`dHash`, `pHash`, `aHash`, firma de color) y exploración en vivo de las tablas operativas del bot en un único espacio de trabajo.

## Operating Context

- Equipo de moderación hispanohablante (interfaz completa en español, `lang="es"`) trabajando en paralelo con Discord durante incidentes de spam, autopromoción o ataques de imágenes duplicadas.
- Acceso privado de registro cerrado (Better Auth con correo y contraseña; cuentas sembradas por administración).
- Selector de servidor restringido al servidor `741237973663612969`.
- La configuración del servidor y las acciones se gestionan desde comandos de Discord; la consola refleja el estado en tiempo real y ofrece inspección profunda de casos, acciones, notas, imágenes y base de datos.

## Capabilities and Constraints

- Rutas y flujos existentes que deben preservarse intactos:
  - `/login`: inicio de sesión privado (sin registro público).
  - `/` (Resumen): métricas clave, gráfico de actividad de 14 días, estado operativo del bot, actividad reciente y casos abiertos.
  - `/cases` (Casos IA): filtrado por fuente (`ai-mod`, `job-guard`) y estado (`pending`, `resolved`, `all`), búsqueda sincronizada en URL, paginación y diálogo de detalle forense.
  - `/activity` (Actividad): alternador entre acciones de moderación y notas internas, filtros por tipo de acción, búsqueda, paginación y diálogo de detalle.
  - `/images` (Imágenes): catálogo visual de imágenes registradas para detección de duplicados, búsqueda, paginación y diálogo con `dHash`/`pHash`/`aHash`, firma de color y URL original.
  - `/data` (Base de datos): explorador de solo lectura de tablas compartidas (excluyendo tablas de autenticación) agrupadas por dominio, con paginación y visor JSON por fila.
  - `/settings` (Configuración): vista de solo lectura de ajustes del servidor, moderación IA, chat IA y canales/permisos.
- Stack técnico fijo: monorepo Turborepo con `apps/web` (TanStack Start, React 19, TanStack Router/Query/Form, oRPC, Better Auth, Tailwind CSS v4) y `packages/ui` (`@midubot/ui`, Intent UI v4, React Aria Components, Heroicons, Recharts, Sonner, `cn`).
- Restricción de rediseño: la interfaz visual usa Intent UI v4 (`@intentui/theme-default`, modo oscuro por defecto) y conserva solo la silueta de `BrandMark`; no reintroducir la identidad visual anterior.

## Brand Commitments

- Nombre del producto: `midubot` (siempre `translate="no"`).
- Único elemento visual heredado obligatorio: la forma geométrica pixel-art de la llama/gota en `BrandMark` (`apps/web/src/components/brand-mark.tsx`, grilla 12×14). Sus colores pueden adaptarse libremente al nuevo sistema visual.
- Idioma de toda la interfaz: español.

## Evidence on Hand

- Datos reales servidos por `@midubot/api` vía oRPC desde Turso (`@midubot/db`): métricas del servidor, desglose diario de acciones, casos de `ai-mod` y `job-guard`, acciones y notas de moderación, registros de imágenes con hashes perceptuales y firma de color, configuración del bot y filas de tablas operativas.
- No inventar capacidades de escritura que no existan en la API (por ejemplo, mutaciones de configuración o resolución directa desde web si el backend es solo lectura).

## Product Principles

- Triaje inmediato primero: los estados urgentes, casos pendientes y señales operativas del bot deben leerse en segundos al abrir la consola.
- Densidad legible sin fatiga: tablas, IDs de Discord, marcas de tiempo y evidencia forense deben mantenerse escaneables y precisas bajo presión.
- Coherencia de sistema entre `apps/web` y `packages/ui`: todos los primitivos, diálogos, filtros y tablas hablan el mismo lenguaje visual.
- Honestidad operativa: reflejar claramente estados vacíos, carga, error, falta de servidor y naturaleza de solo lectura sin adornos engañosos.

## Accessibility & Inclusion

- Mantener y reforzar accesibilidad WCAG 2.2: enlace de salto al contenido, foco visible de alto contraste, navegación completa por teclado, gestión de foco en cambios de ruta y diálogos, etiquetas ARIA semánticas, tablas accesibles para gráficos y respeto a `prefers-reduced-motion`.
