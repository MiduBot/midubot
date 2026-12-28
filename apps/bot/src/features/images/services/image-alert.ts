import { imageControls } from "./image-controls";
import type { AttachmentPayload } from "@/features/ai-moderation/services/evidence-files.service";
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  type ButtonInteraction,
  type Message,
} from "discord.js";
import { ModRoleService } from "@/features/ai-mod/services/mod-role.service";
import { LogChannelService } from "@/features/log-channel";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";
import { logger } from "@/core/logger";

export async function alertImageMatch(
  message: Message,
  name: string,
  confidence: number,
  deleted: boolean,
  until: number,
  files: AttachmentPayload[],
) {
  const guild = message.guild!;
  const id = await LogChannelService.getLogChannel(guild.id);
  const channel = id && (await guild.channels.fetch(id));
  if (!channel || !channel.isSendable()) {
    logger.warn(`Missing image alert channel in ${guild.id}`);
    return;
  }
  const roles = (await ModRoleService.list(guild.id).catch(() => [])).map((r) => r.roleId);
  const t = getTranslation(await LanguageService.getLanguage(guild.id)).monitor;
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setStyle(ButtonStyle.Secondary)
      .setLabel(t.undo_timeout)
      .setCustomId(`imageundo:${message.author.id}:${until}`),
  );
  const controls = imageControls(files, t);
  const payload = {
    content: roles.map((role) => `<@&${role}>`).join(" ") || undefined,
    allowedMentions: { parse: [], roles },
    embeds: [
      {
        color: 0xff9900,
        title: t.duplicate_title,
        description: `<@${message.author.id}> · <#${message.channelId}>\n${deleted ? t.deleted_msg.replace("{id}", message.author.id) : t.failed_delete}\n${until ? "Timeout · 24 h · <t:" + Math.floor(until / 1000) + ":R>" : t.no_new_timeout}`,
        fields: [
          { name: t.matched_image, value: name.slice(0, 1024) },
          { name: t.similarity, value: confidence + "%" },
        ],
      },
    ],
    components: until ? [row] : [],
  };
  try {
    await channel.send({
      ...payload,
      files: controls.files,
      components: [...payload.components, ...controls.rows],
    });
  } catch (error) {
    if (!files.length) throw error;
    await channel.send(payload);
  }
}

export async function undoImageTimeout(interaction: ButtonInteraction) {
  const guild = interaction.guild;
  if (!guild) return;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const t = getTranslation(await LanguageService.getLanguage(guild.id)).monitor;
  const [, user, expiry] = interaction.customId.split(":");
  if (
    !interaction.memberPermissions?.has("ModerateMembers") ||
    interaction.message.author.id !== interaction.client.user.id
  ) {
    await interaction.editReply(t.undo_denied);
    return;
  }
  const target = await guild.members.fetch({ user, force: true });
  const reviewer = await guild.members.fetch(interaction.user.id);
  if (
    user === reviewer.id ||
    (guild.ownerId !== reviewer.id &&
      reviewer.roles.highest.comparePositionTo(target.roles.highest) <= 0)
  ) {
    await interaction.editReply(t.undo_denied);
    return;
  }
  if (
    Number(expiry) <= Date.now() ||
    target.communicationDisabledUntilTimestamp !== Number(expiry)
  ) {
    await interaction.editReply(t.undo_stale);
    return;
  }
  await target.timeout(null, `Image review by ${reviewer.id}`);
  await interaction.editReply(t.undo_done);
  await interaction.message.edit({
    components: interaction.message.components.slice(1).map((row) => row.toJSON()),
    content: t.undo_done + " · <@" + reviewer.id + ">",
    allowedMentions: { parse: [] },
  });
}
