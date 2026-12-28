# Comando para cambiar la decisión de moderación IA

## Intención

Staff puede confirmar por error una tarjeta de revisión de `ai-mod`. Al confirmar, los botones desaparecen y el índice único de `moderation_feedback` impide registrar otra decisión. Hace falta un comando que reemplace la decisión confirmada y, si corresponde, retire la sanción que aplicó el bot.

## Goals

- Agregar el subcomando `{prefix}aimod correct <caseId> <allow|malicious|selfpromo> [motivo]`.
- Reemplazar el feedback existente del target con `action = "correct"`, la etiqueta esperada y el motivo opcional.
- Actualizar el caso enlazado (`resolved`, `resolvedBy`, `resolvedAction`, `resolvedAt`, `feedbackAction`) y extender `moderation_targets.expires_at` a 365 días.
- Cuando la etiqueta esperada sea `allow` y el target tenga una sanción automática de `ai-mod` (`timeout` o `ban`) aún no revocada, intentar retirarla con las mismas comprobaciones que el botón `Deshacer`:
  - `timeout`: retirar solo si `communicationDisabledUntilTimestamp` coincide con `ai_mod_cases.timeout_until_ms`.
  - `ban`: retirar solo si el motivo actual es `ai-mod:<guildId>:<targetId>`.
  - Guardar `action_status = "undone"` si todo salió bien, o `"undo_partial"` si falló parcialmente.
- Mantener los permisos de revisión actuales: `ManageMessages`, rol de mods o notify target. Si hace falta retirar una sanción, exigir además los permisos de Discord necesarios (`BanMembers` para ban, `ModerateMembers` para timeout) y rechazar el comando antes de tocar la base si faltan.
- Reutilizar la lógica de `Deshacer` entre botón y comando para evitar reglas divergentes.
- Actualizar textos es/en, uso del comando, catálogo de ayuda y tests.

## Non-goals

- Casos legacy de `ai_mod_cases` sin `moderation_target_id`.
- Restaurar mensajes ya eliminados o deshacer sanciones manuales ajenas al bot.
- Cambiar configuración de moderación o exponer historial de múltiples decisiones; se mantiene una única fila de feedback por target.
- Migraciones de esquema.

## Constraints

- El comando usa `ai_mod_cases.id` (el visible en `aimod case <id>` y en el footer) y resuelve el target mediante `moderation_target_id`.
- La sustitución del feedback debe ser atómica: borrar la fila anterior e insertar la nueva dentro de la misma transacción que resuelve el caso y extiende la retención.
- Si el target ya está en `undone` o `undo_partial`, no se reintenta la sanción.
- Un caso no encontrado o de otro guild responde con el mensaje existente de caso no encontrado. Una etiqueta inválida responde con el mensaje existente de etiqueta inválida.
- La respuesta del comando reutiliza los resultados existentes: decisión corregida, sanción retirada o retiro parcial.

## Approaches

1. **Elegida: subcomando dentro de `aimod`.** Extiende `aimod.command.ts`, agrega un método de reemplazo en `ModerationReviewService` y extrae la lógica de retiro de sanción compartida con `review-button.handler.ts`. Consistente con el resto de comandos y sin tocar el esquema.
2. **Descartada: comando nuevo separado.** Duplica registro, permisos y ayuda sin ventaja.
3. **Descartada: slash command.** El bot no tiene infraestructura de slash commands; más trabajo para el mismo resultado.

## Decisions

- Sintaxis elegida: `{prefix}aimod correct <caseId> <etiqueta> [motivo]`; el motivo es el resto de los argumentos.
- El servicio existente `confirm`/`correct` conserva su comportamiento estricto para botones y modal. Se agrega un método separado que permite reemplazar feedback.
- Se extrae un helper de retiro de sanción usado por botón y comando. El botón conserva su texto y comportamiento actuales; el comando solo intenta retirar si la nueva etiqueta es `allow` y hay `ban` o `timeout` en la acción del target.
- Permisos de ejecución: el registro de `aimod` y el handler aceptan usuarios con permiso de revisión para `correct`; los demás subcomandos de configuración siguen restringidos a administradores.
- Casos sin `moderation_target_id` responden con un mensaje localizado indicando que el caso no admite este comando.

## What remains

Plan de implementación y tareas: método de reemplazo y tests del servicio, helper de retiro compartido y tests del handler de botones, rama del comando `correct` con permisos/errores y tests, textos/ayuda y verificación completa de la suite.
