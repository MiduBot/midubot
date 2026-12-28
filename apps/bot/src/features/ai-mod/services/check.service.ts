import {
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType, codeBlock,
  type ButtonInteraction, type MessageReplyOptions,
} from "discord.js";
import type { Translations } from "@/i18n";
import type { CasesService } from "./cases.service";

type Action = Awaited<ReturnType<typeof CasesService.recentActions>>[number];

function undoId(row: Action): string | null {
  if (row.feedback || !row.action) return null;
  const until = row.timeoutUntil ?? 0;
  if (row.targetId) {
    if (!row.targetStatus || ["undone", "undo_partial"].includes(row.targetStatus)) return null;
    if (row.action.includes("timeout") && !until) return null;
    return `modreview_${row.targetId}_undo_${until}_check`;
  }
  if (row.resolved || !until) return null;
  return `aimod_${row.id}_incorrect_${until}_check`;
}

export function buildActionCheck(
  actions: Action[], t: Translations, usernames: ReadonlyMap<string, string>, autonomous: boolean,
) {
  const buttons = new ActionRowBuilder<ButtonBuilder>();
  const lines = actions.map((row) => {
    const id = undoId(row);
    buttons.addComponents(new ButtonBuilder()
      .setCustomId(id ?? `aimod_disabled_${row.id}`)
      .setLabel(`${t.aiMod.revoke} #${row.id}`)
      .setStyle(ButtonStyle.Danger)
      .setDisabled(!id));
    const date = new Date(row.at * 1000).toISOString().slice(0, 16).replace("T", " ");
    const verdict = row.verdict === 1 ? t.aiMod.case_verdict_malicious
      : row.verdict === 2 ? t.aiMod.case_verdict_selfpromo : t.aiMod.case_verdict_unknown;
    const action = (row.action ?? "—").replace(/[`\r\n]/g, " ").slice(0, 90);
    const state = row.targetStatus === "undo_partial" ? t.aiMod.undo_partial
      : row.targetStatus === "undone" || (!row.targetId && row.feedback === "incorrect")
        ? t.aiMod.revoked : row.feedback ? t.aiMod.case_status_resolved : !id ? t.aiMod.not_revocable : "";
    const username = usernames.get(row.authorId);
    const author = username ? `@${username.replace(/[`\r\n]/g, " ")}` : `ID ${row.authorId}`;
    return [`#${row.id}`, `${date} UTC`, author, action, `${verdict} ${Math.round(row.confidence * 100)}%`, state]
      .filter(Boolean).join(" | ");
  });
  return {
    content: [
      autonomous ? t.aiMod.autonomous_on : t.aiMod.autonomous_off,
      codeBlock(lines.join("\n") || t.aiMod.check_empty),
    ].join("\n"),
    components: actions.length ? [buttons] : [],
    allowedMentions: { parse: [], repliedUser: false },
  } satisfies MessageReplyOptions;
}

export async function disableCheckButton(interaction: ButtonInteraction) {
  const row = interaction.message.components[0];
  if (row?.type !== ComponentType.ActionRow) return;
  const updated = new ActionRowBuilder<ButtonBuilder>();
  for (const component of row.components) {
    if (component.type !== ComponentType.Button) return;
    const button = ButtonBuilder.from(component);
    if (component.customId === interaction.customId) button.setDisabled(true);
    updated.addComponents(button);
  }
  await interaction.message.edit({ components: [updated] });
}
