# AI Mod Decision Command Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permitir que staff corrija una decisión de revisión de `ai-mod` con `{prefix}aimod correct <caseId> <label> [motivo]`, reemplazando el feedback confirmado y retirando la sanción automática cuando la nueva etiqueta es `allow`.

**Architecture:** Se agrega un método transaccional de reemplazo en `ModerationReviewService`, se extrae el retiro de timeout/ban a un helper compartido entre el botón `Deshacer` y el nuevo comando, y se añade la rama `correct` al handler existente de `aimod` con permisos de revisión.

**Tech Stack:** Bun, TypeScript, discord.js, Drizzle/libSQL, `bun:test`.

**Spec:** `docs/superpowers/specs/2026-12-22-aimod-decision-command-design.md`

## Global Constraints

- El comando usa `ai_mod_cases.id` y resuelve el target con `moderation_target_id`.
- No hay migración de esquema.
- `confirm` y `correct` existentes conservan su semántica estricta (conflicto único = `false`).
- El reemplazo de feedback debe ocurrir en una sola transacción junto con la resolución del caso y la extensión a 365 días.
- Si `allow` requiere retirar sanción, validar `ManageMessages`, `BanMembers` para ban y `ModerateMembers` para timeout antes de tocar la base.
- No se reintenta la sanción si `moderation_targets.action_status` ya es `undone` o `undo_partial`.
- No se tocan casos legacy sin `moderation_target_id`.

## Review Focus

- `timeout` reemplazado por un moderador: no debe quitarse; debe quedar `undo_partial` (Task 2, helper tests).
- Ban manual con motivo distinto de `ai-mod:<guildId>:<targetId>`: no debe levantarse; debe quedar `undo_partial` (Task 2, helper tests).
- Caso legacy sin `moderation_target_id`: debe responder localizado y no modificar feedback (Task 3, comando tests).
- Staff con permiso de revisión pero sin permiso de sanción cuando hace falta retirar ban/timeout: debe rechazarse antes de `changeDecision` (Task 3, comando tests).
- Target ya revocado (`undone`/`undo_partial`) o timeout ya vencido: no repetir efectos de Discord; guardar la corrección correctamente (Task 2 y Task 3 tests).

---

### Task 1: Reemplazo transaccional de feedback

**Files:**
- Modify: `apps/bot/src/features/ai-moderation/services/review.service.ts`
- Test: `apps/bot/tests/unit/features/ai-moderation/review.service.test.ts`

**Interfaces:**
- Consumes: `CorrectionInput`, `isAllowedLabel`, `writeFeedback`, `resolveCase` existentes en `review.service.ts`.
- Produces: `ModerationReviewService.changeDecision(input: CorrectionInput): Promise<boolean>`.

- [ ] **Step 1: Escribir tests fallidos**

En `review.service.test.ts`, agregar `delete` al mock de `db` y estos casos:

```ts
delete: () => ({
  where: async () => {
    operations.push("delete");
  },
}),
```

```ts
it("replaces feedback atomically and extends retention", async () => {
  const before = Date.now();
  expect(await ModerationReviewService.changeDecision({
    targetId: 7, guildId: "g1", feature: "ai-mod",
    expectedLabel: "allow", reason: "confirmé por error", reviewerId: "mod2",
  })).toBe(true);
  expect(operations).toEqual(["delete", "insert", "update", "update"]);
  expect(insertedValues[0]).toMatchObject({
    targetId: 7, guildId: "g1", feature: "ai-mod", action: "correct",
    expectedLabel: "allow", reason: "confirmé por error", reviewerId: "mod2",
  });
  expect(updatedValues[0]).toMatchObject({
    resolved: true, resolvedBy: "mod2", resolvedAction: "correct", feedbackAction: "correct",
  });
  expect((updatedValues[1].expiresAt as Date).getTime())
    .toBeGreaterThanOrEqual(before + 365 * 24 * 60 * 60 * 1_000);
});

it("rejects labels not allowed by feature before changing anything", async () => {
  expect(await ModerationReviewService.changeDecision({
    targetId: 7, guildId: "g1", feature: "ai-mod",
    expectedLabel: "job_offer", reason: null, reviewerId: "mod2",
  })).toBe(false);
  expect(operations).toEqual([]);
});
```

- [ ] **Step 2: Correr test para ver fallo**

Run (workdir `apps/bot`): `bun test --isolate tests/unit/features/ai-moderation/review.service.test.ts`

Expected: FAIL porque `changeDecision` no existe.

- [ ] **Step 3: Implementar reemplazo**

En `review.service.ts`:
- Cambiar `writeFeedback(input, replace = false)` y, dentro de la transacción antes del `insert`, borrar la fila existente cuando `replace` sea true: `tx.delete(moderationFeedbackTable).where(eq(moderationFeedbackTable.targetId, input.targetId))`.
- Agregar `static changeDecision(input: CorrectionInput): Promise<boolean>`: valida `isAllowedLabel(input.feature, input.expectedLabel)`; si falla devuelve `Promise.resolve(false)`; si pasa llama `writeFeedback({ targetId: input.targetId, guildId: input.guildId, feature: input.feature, action: "correct", expectedLabel: input.expectedLabel, reason: input.reason, reviewerId: input.reviewerId }, true)`.
- `confirm` y `correct` siguen llamando `writeFeedback` sin el flag (`replace = false`).

- [ ] **Step 4: Verificar tests**

Run (workdir `apps/bot`): `bun test --isolate tests/unit/features/ai-moderation/review.service.test.ts`

Expected: PASS todos los tests del archivo.

- [ ] **Step 5: Commit**

```bash
git add apps/bot/src/features/ai-moderation/services/review.service.ts apps/bot/tests/unit/features/ai-moderation/review.service.test.ts
git commit -m "feat(ai-mod): allow replacing moderation feedback"
```

---

### Task 2: Helper compartido para retirar sanciones

**Files:**
- Create: `apps/bot/src/features/ai-moderation/services/sanction-undo.service.ts`
- Modify: `apps/bot/src/features/ai-moderation/handlers/review-button.handler.ts`
- Create: `apps/bot/tests/unit/features/ai-moderation/sanction-undo.service.test.ts`

**Interfaces:**
- Consumes: `ModerationRunsService.setTargetAction(targetId, action, status)` y `ModerationTargetRow` de `runs.service.ts`.
- Produces: `undoModerationSanction(input: { guild: Guild; target: Pick<ModerationTargetRow, "id" | "authorId" | "action">; timeoutUntil: number; reviewerId: string }): Promise<{ complete: boolean }>`.

- [ ] **Step 1: Escribir tests fallidos del helper**

Crear `sanction-undo.service.test.ts` mockeando `ModerationRunsService.setTargetAction`. Cubrir:

```ts
it("removes a matching timeout and marks the target undone", async () => {
  const timeout = mock(async () => {});
  const guild = makeGuild({ member: makeMember({ until, timeout, current: until }) });
  const result = await undoModerationSanction({
    guild, target: { id: 41, authorId: "offender", action: "delete+timeout" },
    timeoutUntil: until, reviewerId: "reviewer",
  });
  expect(result).toEqual({ complete: true });
  expect(timeout).toHaveBeenCalledWith(null, "ai-mod #41 · reviewer");
  expect(setTargetAction).toHaveBeenCalledWith(41, "delete+timeout", "undone");
});

it("leaves a replacement timeout in place and marks partial", async () => {
  const timeout = mock(async () => {});
  const guild = makeGuild({
    member: makeMember({ until, timeout, current: until + 30000 }),
  });
  const result = await undoModerationSanction({
    guild, target: { id: 41, authorId: "offender", action: "timeout" },
    timeoutUntil: until, reviewerId: "reviewer",
  });
  expect(result).toEqual({ complete: false });
  expect(timeout).not.toHaveBeenCalled();
  expect(setTargetAction).toHaveBeenCalledWith(41, "timeout", "undo_partial");
});

it("unbans only a ban with this case's reason", async () => {
  const remove = mock(async () => {});
  for (const [reason, expectedCalls] of [["manual", 0], ["ai-mod:g1:41", 1]] as const) {
    setTargetAction.mockClear();
    remove.mockClear();
    const guild = makeGuild({ banReason: reason, remove });
    const result = await undoModerationSanction({
      guild, target: { id: 41, authorId: "offender", action: "delete+ban" },
      timeoutUntil: 0, reviewerId: "reviewer",
    });
    expect(result).toEqual({ complete: expectedCalls === 1 });
    expect(remove).toHaveBeenCalledTimes(expectedCalls);
    if (expectedCalls) expect(remove)
      .toHaveBeenCalledWith("offender", "ai-mod #41 · reviewer");
    expect(setTargetAction).toHaveBeenCalledWith(
      41, "delete+ban", expectedCalls ? "undone" : "undo_partial",
    );
  }
});
```

`makeGuild` expone `id: "g1"`, `members.fetch`, `bans.fetch` y `bans.remove`; `makeMember` expone `communicationDisabledUntilTimestamp`, `isCommunicationDisabled` y `timeout`.

- [ ] **Step 2: Correr tests para ver fallo**

Run (workdir `apps/bot`): `bun test --isolate tests/unit/features/ai-moderation/sanction-undo.service.test.ts`

Expected: FAIL porque el módulo `sanction-undo.service` no existe.

- [ ] **Step 3: Implementar helper y reutilizarlo**

Crear `sanction-undo.service.ts` con la lógica exacta del bloque `match[3]` actual de `review-button.handler.ts`:
- `banned = target.action.split("+").includes("ban")`.
- Si `timeoutUntil > Date.now()`, fetch del member; si `communicationDisabledUntilTimestamp === timeoutUntil`, `member.timeout(null, \`ai-mod #<targetId> · <reviewerId>\`)`; si el member está en timeout distinto, `complete = false`; errores => `complete = false`.
- Si `banned`, fetch del ban; si `ban.reason === \`ai-mod:<guildId>:<targetId>\``, remover con `\`ai-mod #<targetId> · <reviewerId>\``; si no coincide o falla, `complete = false`.
- Llamar `ModerationRunsService.setTargetAction(target.id, target.action, complete ? "undone" : "undo_partial")`.
- Devolver `{ complete }`.

En `review-button.handler.ts`, reemplazar el bloque de side effects `timeout`/`ban` por una llamada a `undoModerationSanction({ guild, target, timeoutUntil, reviewerId: interaction.user.id })`; conservar el mensaje `result` y `disableCheckButton`.

- [ ] **Step 4: Verificar tests nuevos y existentes**

Run (workdir `apps/bot`): `bun test --isolate tests/unit/features/ai-moderation/sanction-undo.service.test.ts tests/unit/features/ai-moderation/review.handler.test.ts`

Expected: PASS ambos archivos.

- [ ] **Step 5: Commit**

```bash
git add apps/bot/src/features/ai-moderation/services/sanction-undo.service.ts apps/bot/src/features/ai-moderation/handlers/review-button.handler.ts apps/bot/tests/unit/features/ai-moderation/sanction-undo.service.test.ts
git commit -m "refactor(ai-mod): share sanction undo logic"
```

---

### Task 3: Comando `aimod correct` con permisos, i18n y ayuda

**Files:**
- Modify: `apps/bot/src/features/ai-moderation/services/review-permissions.service.ts`
- Modify: `apps/bot/src/commands/registry.ts`
- Modify: `apps/bot/src/features/ai-mod/commands/aimod.command.ts`
- Modify: `apps/bot/src/i18n/es.ts`
- Modify: `apps/bot/src/i18n/en.ts`
- Modify: `apps/bot/src/commands/help/catalog.ts`
- Test: `apps/bot/tests/unit/features/ai-mod/commands.test.ts`
- Test: `apps/bot/tests/unit/features/ai-mod/i18n.test.ts`

**Interfaces:**
- Consumes: `ModerationReviewService.changeDecision`, `ModerationRunsService.getTarget`, `undoModerationSanction`, `CasesService.get`, `PermissionFlagsBits`.
- Produces:
  - `canReviewModeration(source: ButtonInteraction | ModalSubmitInteraction | Message): Promise<boolean>`.
  - Rama `sub === "correct"` en `handleAimodCommand`.
  - Claves i18n `usage_aimod` actualizada y `case_decision_unsupported`.

- [ ] **Step 1: Escribir tests fallidos del comando**

En `commands.test.ts`, importar `getCommand` desde `@/commands/registry`. Agregar mocks de módulos:

```ts
const reviewMock = { changeDecision: mock(async () => true) };
const runsMock = { getTarget: mock(async () => null) };
const undoMock = mock(async () => ({ complete: true }));
mock.module("@/features/ai-moderation/services/review.service", () => ({
  ModerationReviewService: reviewMock,
}));
mock.module("@/features/ai-moderation/services/runs.service", () => ({
  ModerationRunsService: runsMock,
}));
mock.module("@/features/ai-moderation/services/sanction-undo.service", () => ({
  undoModerationSanction: undoMock,
}));
```

Ampliar `makeMsg` para aceptar `boolean | ((permission: unknown) => boolean)`. En `beforeEach`, limpiar y restaurar `reviewMock.changeDecision`, `runsMock.getTarget` y `undoMock` a sus valores por defecto (`true`, `null`, `{ complete: true }`). Agregar factories:

```ts
function makeCase(overrides: Record<string, unknown> = {}) {
  return {
    id: 42, guildId: "g1", authorId: "u1", channelId: "c1", messageId: "m1",
    content: "x", verdict: 1, confidence: 0.5, platform: 0, reason: null,
    actionTaken: null, resolved: false, resolvedBy: null, resolvedAction: null,
    feedbackAction: null, promptPending: false, promptError: null,
    moderationTargetId: 77, timeoutUntil: null, ...overrides,
  };
}

function makeTarget(overrides: Record<string, unknown> = {}) {
  return {
    id: 77, runId: 1, candidateIndex: 0, guildId: "g1", messageId: "m1",
    authorId: "offender", channelId: "c1", content: "x", attachments: [],
    finalLabel: "malicious", action: "none", actionStatus: "pending",
    audited: false, expiresAt: new Date(), createdAt: new Date(), ...overrides,
  };
}
```

Agregar tests:

```ts
it("replaces feedback and undoes timeout when correcting to allow", async () => {
  const msg = makeMsg((p) => [
    PermissionFlagsBits.ManageGuild, PermissionFlagsBits.ManageMessages,
    PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.BanMembers,
  ].includes(p as never));
  const until = Date.now() + 60_000;
  casesMock.get.mockResolvedValueOnce(makeCase({
    id: 42, moderationTargetId: 77, timeoutUntil: until,
  }));
  runsMock.getTarget.mockResolvedValueOnce(makeTarget({
    id: 77, action: "delete+timeout", actionStatus: "pending",
  }));
  await handleAimodCommand(msg, ["correct", "42", "allow", "confirmé", "por", "error"], "m!");
  expect(reviewMock.changeDecision).toHaveBeenCalledWith({
    targetId: 77, guildId: "g1", feature: "ai-mod", expectedLabel: "allow",
    reason: "confirmé por error", reviewerId: msg.author.id,
  });
  expect(undoMock).toHaveBeenCalledWith(expect.objectContaining({
    target: expect.objectContaining({ id: 77, action: "delete+timeout" }),
    timeoutUntil: until, reviewerId: msg.author.id,
  }));
  expect(String((msg.reply as any).mock.calls[0][0])).toContain("Falso positivo guardado");
});

it("reports partial undo", async () => {
  undoMock.mockResolvedValueOnce({ complete: false });
  // mismo setup que el anterior
  expect(String((msg.reply as any).mock.calls[0][0])).toContain("Revisa la sanción manualmente");
});

it("does not undo for malicious or already revoked targets", async () => {
  casesMock.get.mockResolvedValueOnce(makeCase({ moderationTargetId: 77 }));
  runsMock.getTarget.mockResolvedValueOnce(makeTarget({ action: "timeout", actionStatus: "pending" }));
  await handleAimodCommand(makeMsg(), ["correct", "42", "malicious"], "m!");
  expect(reviewMock.changeDecision).toHaveBeenCalledWith(expect.objectContaining({ expectedLabel: "malicious" }));
  expect(undoMock).not.toHaveBeenCalled();

  reviewMock.changeDecision.mockClear();
  undoMock.mockClear();
  casesMock.get.mockResolvedValueOnce(makeCase({ moderationTargetId: 77, timeoutUntil: Date.now() + 60000 }));
  runsMock.getTarget.mockResolvedValueOnce(makeTarget({ action: "timeout", actionStatus: "undone" }));
  await handleAimodCommand(makeMsg(), ["correct", "42", "allow"], "m!");
  expect(reviewMock.changeDecision).toHaveBeenCalled();
  expect(undoMock).not.toHaveBeenCalled();
});

it("denies undo before changing feedback when sanction permission is missing", async () => {
  const msg = makeMsg((p) => [
    PermissionFlagsBits.ManageGuild, PermissionFlagsBits.ManageMessages,
    PermissionFlagsBits.ModerateMembers,
  ].includes(p as never));
  casesMock.get.mockResolvedValueOnce(makeCase({ moderationTargetId: 77 }));
  runsMock.getTarget.mockResolvedValueOnce(makeTarget({ action: "delete+ban", actionStatus: "pending" }));
  await handleAimodCommand(msg, ["correct", "42", "allow"], "m!");
  expect(reviewMock.changeDecision).not.toHaveBeenCalled();
  expect(undoMock).not.toHaveBeenCalled();
  expect(msg.reply).toHaveBeenCalled();
});

it("rejects legacy cases, invalid labels and wrong guilds", async () => {
  const legacy = makeMsg();
  casesMock.get.mockResolvedValueOnce(makeCase({ moderationTargetId: null }));
  await handleAimodCommand(legacy, ["correct", "42", "allow"], "m!");
  expect(reviewMock.changeDecision).not.toHaveBeenCalled();
  expect(legacy.reply).toHaveBeenCalledWith(expect.stringContaining("no tiene objetivo"));

  const invalid = makeMsg();
  await handleAimodCommand(invalid, ["correct", "42", "job_offer"], "m!");
  expect(reviewMock.changeDecision).not.toHaveBeenCalled();
  expect(invalid.reply).toHaveBeenCalledWith(expect.stringContaining("Etiqueta no válida"));

  const wrongGuild = makeMsg();
  casesMock.get.mockResolvedValueOnce(makeCase({ guildId: "other", moderationTargetId: 77 }));
  await handleAimodCommand(wrongGuild, ["correct", "42", "allow"], "m!");
  expect(wrongGuild.reply).toHaveBeenCalledWith(expect.stringContaining("no encontrado"));
});

it("allows notify targets to execute aimod", async () => {
  const msg = makeMsg(false);
  notifyMock.list.mockResolvedValueOnce([
    { targetType: "user", targetId: msg.author.id },
  ] as never);
  expect(await getCommand("aimod")?.canExecute?.(msg)).toBe(true);
});
```

Completar los tests con los mensajes reales anteriores. Agregar un test de permiso de revisión configurado por rol mod que llegue a `CasesService.get` sin `no_permission`, y un test de argumentos faltantes que responda el usage actualizado. En `i18n.test.ts` agregar:

```ts
expect(typeof t.aiMod.case_decision_unsupported).toBe("string");
expect(t.aiMod.usage_aimod).toContain("correct");
```

- [ ] **Step 2: Correr tests para ver fallo**

Run (workdir `apps/bot`): `bun test --isolate tests/unit/features/ai-mod/commands.test.ts tests/unit/features/ai-mod/i18n.test.ts`

Expected: FAIL por el subcomando no implementado y claves faltantes.

- [ ] **Step 3: Implementar permisos, comando, i18n y ayuda**

`review-permissions.service.ts`: aceptar `Message` además de las interacciones. Resolver `guildId`, `member` y user ID según si la fuente tiene `author` (`Message`) o `user` (interacción), manteniendo la misma lógica de `ManageMessages`, `ModRoleService.list` y `NotifyTargetsService.list`.

`registry.ts`: importar `canReviewModeration` y usar para `aimod` un `canExecute` que permita `hasPermissionOrModeratorRole(message) || canReviewModeration(message)`.

`aimod.command.ts`:
- Permitir `correct` en el gate de permisos usando `canReviewModeration(message)`; mantener `admin` para configuración y `check` como está.
- Agregar rama `else if (sub === "correct") await handleCorrectDecision(message, guildId, args.slice(1), t, usage);`.
- Implementar `handleCorrectDecision`:
  1. Parsear `<caseId>` numérico (`^\d+$`) y `<label>` en minúsculas; si faltan argumentos responder `usage`; si label no es `allow|malicious|selfpromo` responder `t.aiMod.review_invalid_label`.
  2. `CasesService.get(caseId)`, verificar `row.guildId === guildId`; si no, `t.aiMod.case_not_found.replace("{id}", String(caseId))`; si `row.moderationTargetId` es null, `t.aiMod.case_decision_unsupported`.
  3. `ModerationRunsService.getTarget(targetId)`, verificar target y guild; si falta responder `t.aiMod.review_target_missing`.
  4. `timeoutUntil = row.timeoutUntil ?? 0`; `banned = target.action.split("+").includes("ban")`; `hasTimeout = target.action.split("+").includes("timeout") && timeoutUntil > 0`; `activeStatus = target.actionStatus !== "undone" && target.actionStatus !== "undo_partial"`; `shouldUndo = label === "allow" && activeStatus && (banned || hasTimeout)`.
  5. Si `shouldUndo`, exigir en `message.member.permissions.has`: `ManageMessages`, y `BanMembers` si `banned`, y `ModerateMembers` si `hasTimeout`; si falta, responder `t.aiMod.no_permission` y salir sin escribir.
  6. `reason = args.slice(2).join(" ").trim() || null`; llamar `ModerationReviewService.changeDecision` con feature `"ai-mod"` y `reviewerId: message.author.id`. Si devuelve false, responder `t.aiMod.review_invalid_label`.
  7. Si `!shouldUndo`, responder `t.aiMod.review_corrected`. Si `shouldUndo`, llamar `undoModerationSanction({ guild: message.guild!, target, timeoutUntil, reviewerId: message.author.id })` y responder `complete ? t.aiMod.undone : t.aiMod.undo_partial`.

`i18n/es.ts` y `i18n/en.ts`: actualizar `usage_aimod` con `correct <id> <allow|malicious|selfpromo> [motivo]` y agregar `case_decision_unsupported` ("Este caso no tiene objetivo de moderación vinculado." / "This case has no linked moderation target.").

`catalog.ts`: en las entradas `aimod` es/en, actualizar usage, agregar bullet y ejemplo de `aimod correct`, y agregar una entrada de subcomando `aimod-correct` (es y en) con usage `{prefix}aimod correct <id> <allow|malicious|selfpromo> [motivo]`, permisos de revisión y detalle de que reemplaza la decisión y retira sanciones automáticas si corresponde.

- [ ] **Step 4: Verificar tests focalizados**

Run (workdir `apps/bot`): `bun test --isolate tests/unit/features/ai-mod/commands.test.ts tests/unit/features/ai-mod/i18n.test.ts tests/unit/features/ai-moderation/review.handler.test.ts tests/unit/features/ai-moderation/sanction-undo.service.test.ts tests/unit/features/ai-moderation/review.service.test.ts`

Expected: PASS todos.

- [ ] **Step 5: Verificación completa**

Run (workdir repo root): `bun test`

Expected: PASS suite completa.

- [ ] **Step 6: Commit**

```bash
git add apps/bot/src/features/ai-moderation/services/review-permissions.service.ts apps/bot/src/commands/registry.ts apps/bot/src/features/ai-mod/commands/aimod.command.ts apps/bot/src/i18n/es.ts apps/bot/src/i18n/en.ts apps/bot/src/commands/help/catalog.ts apps/bot/tests/unit/features/ai-mod/commands.test.ts apps/bot/tests/unit/features/ai-mod/i18n.test.ts
git commit -m "feat(ai-mod): add correct decision command"
```
