import { ComponentType, MessageFlags, type ButtonInteraction } from "discord.js";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";
import { DuplicateImageError, ImageService } from "../services/image.service";
import { logger } from "@/core/logger";
import { queueSavedImageSweep } from "../services/image-match.service";

const saving = new Set<string>();

export async function saveAlertImage(interaction: ButtonInteraction) {
  const { guild, message, customId } = interaction;
  if (!guild) return;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const t = getTranslation(await LanguageService.getLanguage(guild.id)).monitor;
  if (
    !interaction.memberPermissions?.has("ManageMessages") ||
    message.author.id !== interaction.client.user.id
  ) {
    await interaction.editReply(t.save_denied);
    return;
  }
  const [, number, authorId] = /^saveimage:([1-9]|10)(?::(\d+))?$/.exec(customId) ?? [];
  const file = number && message.attachments.find((item) => item.name.startsWith(number + "-"));
  if (!file || !file.contentType?.startsWith("image/") || saving.has(file.id)) {
    await interaction.editReply(t.save_failed);
    return;
  }
  saving.add(file.id);
  try {
    let label = t.image_saved;
    try {
      await ImageService.addImage(guild.id, file.name, file.url);
      if (authorId) queueSavedImageSweep(guild, authorId, file.url);
    } catch (error) {
      if (!(error instanceof DuplicateImageError)) {
        await interaction.editReply(t.save_failed);
        return;
      }
      label = t.image_exists;
    }
    await interaction.editReply(label + " · " + file.name);
    const latest = await message.fetch(true);
    const components = latest.components.map((row) => {
      const data = row.toJSON();
      if (data.type === ComponentType.ActionRow) {
        for (const button of data.components) {
          if (
            button.type === ComponentType.Button &&
            "custom_id" in button &&
            button.custom_id === customId
          ) {
            button.disabled = true;
            button.label = label + " " + number;
          }
        }
      }
      return data;
    });
    await latest.edit({ components });
  } catch (error) {
    logger.warn(`Could not update image alert ${message.id}: ${error}`);
  } finally {
    saving.delete(file.id);
  }
}
