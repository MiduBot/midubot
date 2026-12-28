import { MessageFlags, type ButtonInteraction } from "discord.js";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";
import { LinkNewcomerService } from "../services/link-newcomer.service";

export async function unlockNewcomerLinks(interaction: ButtonInteraction) {
  const { guild, message, user } = interaction;
  if (!guild) return;
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const t = getTranslation(await LanguageService.getLanguage(guild.id)).linknewcomer;
  if (!interaction.memberPermissions?.has("ManageMessages") ||
      message.author.id !== interaction.client.user.id) {
    await interaction.editReply(t.denied);
    return;
  }

  const [, userId, joined, expiry] = interaction.customId.split(":");
  const joinedAt = Number(joined);
  const unlockAt = Number(expiry);
  const config = await LinkNewcomerService.getConfig(guild.id);
  const member = await guild.members.fetch({ user: userId, force: true }).catch(() => null);
  if (!config.enabled || member?.joinedTimestamp !== joinedAt ||
      joinedAt + config.thresholdMs !== unlockAt || Date.now() >= unlockAt ||
      await LinkNewcomerService.isUnlocked(guild.id, userId, joinedAt, unlockAt)) {
    await interaction.editReply(t.stale);
    return;
  }
  await LinkNewcomerService.unlock(guild.id, userId, joinedAt, unlockAt, user.id);
  const result = t.unlocked.replace("{mod}", "<@" + user.id + ">");
  await interaction.editReply(result);
  await message.edit({
    content: result,
    components: [],
    allowedMentions: { parse: [] },
  });
}
