import {
  MessageFlags,
  PermissionFlagsBits,
  LabelBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  type ButtonInteraction,
} from "discord.js";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";
import { ModerationReviewService } from "../services/review.service";
import { ModerationRunsService } from "../services/runs.service";
import { canReviewModeration } from "../services/review-permissions.service";
import { disableCheckButton } from "@/features/ai-mod/services/check.service";

const REVIEW_BUTTON = /^modreview_(\d+)_(confirm|correct|undo_(\d+)(_check)?)$/;

export async function handleModerationReviewButton(
  interaction: ButtonInteraction,
): Promise<void> {
  const match = interaction.customId.match(REVIEW_BUTTON);
  if (!match || !interaction.guildId) return;

  const targetId = Number(match[1]);
  const action = match[2];
  const lang = await LanguageService.getLanguage(interaction.guildId);
  const t = getTranslation(lang);

  if (!(await canReviewModeration(interaction))) {
    await interaction.reply({ content: t.aiMod.no_permission, flags: MessageFlags.Ephemeral });
    return;
  }

  const target = await ModerationRunsService.getTarget(targetId);
  const run = target ? await ModerationRunsService.getRun(target.runId) : null;
  if (!target || !run || target.guildId !== interaction.guildId || run.guildId !== interaction.guildId) {
    await interaction.reply({ content: t.aiMod.review_target_missing, flags: MessageFlags.Ephemeral });
    return;
  }

  if (action === "confirm" && run.feature === "ai-mod" && run.mode === "autonomous" &&
      run.reporterId === null && !interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({ content: t.aiMod.no_permission, flags: MessageFlags.Ephemeral });
    return;
  }

  if (match[3] !== undefined) {
    const guild = interaction.guild;
    const timeoutUntil = Number(match[3]);
    const permissions = interaction.memberPermissions;
    const banned = target.action.split("+").includes("ban");
    if (!guild || run.feature !== "ai-mod" ||
        !permissions?.has(PermissionFlagsBits.ManageMessages) ||
        (banned && !permissions.has(PermissionFlagsBits.BanMembers)) ||
        (timeoutUntil && (!target.action.includes("timeout") || !permissions.has(PermissionFlagsBits.ModerateMembers)))) {
      await interaction.reply({ content: t.aiMod.no_permission, flags: MessageFlags.Ephemeral });
      return;
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    // The unique feedback row claims this case before any Discord side effects.
    const claimed = await ModerationReviewService.correct({
      targetId, guildId: guild.id, feature: "ai-mod", reviewerId: interaction.user.id,
      expectedLabel: "allow", reason: null,
    });
    if (!claimed) {
      await interaction.editReply(t.aiMod.case_already_resolved);
      if (match[4]) await disableCheckButton(interaction);
      return;
    }

    let complete = true;
    if (timeoutUntil > Date.now()) {
      try {
        const member = await guild.members.fetch({ user: target.authorId, force: true });
        if (member.communicationDisabledUntilTimestamp === timeoutUntil) {
          await member.timeout(null, `ai-mod #${targetId} · ${interaction.user.id}`);
        } else if (member.isCommunicationDisabled()) {
          complete = false;
        }
      } catch {
        complete = false;
      }
    }
    if (banned) {
      try {
        const ban = await guild.bans.fetch({ user: target.authorId, force: true });
        if (ban.reason === `ai-mod:${guild.id}:${targetId}`) {
          await guild.bans.remove(target.authorId, `ai-mod #${targetId} · ${interaction.user.id}`);
        } else {
          complete = false;
        }
      } catch {
        complete = false;
      }
    }
    const result = !complete ? t.aiMod.undo_partial
      : banned || timeoutUntil ? t.aiMod.undone : t.aiMod.review_corrected;
    await ModerationRunsService.setTargetAction(targetId, target.action, complete ? "undone" : "undo_partial");
    if (match[4]) {
      await disableCheckButton(interaction);
    } else {
      await interaction.message.edit({
        content: `${result} · <@${interaction.user.id}>`, components: [], allowedMentions: { parse: [] },
      });
    }
    await interaction.editReply(result);
    return;
  }

  if (action === "correct") {
    const modal = new ModalBuilder()
      .setCustomId(`modreview_correct:${targetId}`)
      .setTitle(t.aiMod.review_correct_title)
      .addLabelComponents(
        new LabelBuilder()
          .setLabel(t.aiMod.review_expected_label)
          .setTextInputComponent(
            new TextInputBuilder()
              .setCustomId("expected_label")
              .setPlaceholder(run.feature === "ai-mod" ? "allow, malicious, selfpromo" : "allow, job_offer")
              .setStyle(TextInputStyle.Short)
              .setRequired(true),
          ),
        new LabelBuilder()
          .setLabel(t.aiMod.review_reason_label)
          .setTextInputComponent(
            new TextInputBuilder()
              .setCustomId("reason")
              .setStyle(TextInputStyle.Paragraph)
              .setRequired(false),
          ),
      );
    await interaction.showModal(modal);
    return;
  }

  const confirmed = await ModerationReviewService.confirm(
    targetId,
    interaction.guildId,
    run.feature,
    interaction.user.id,
  );
  if (!confirmed) {
    await interaction.reply({ content: t.aiMod.case_already_resolved, flags: MessageFlags.Ephemeral });
    return;
  }

  await interaction.message.edit({ components: [] });
  await interaction.reply({ content: t.aiMod.review_confirmed, flags: MessageFlags.Ephemeral });
}
