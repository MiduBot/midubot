import { isProjectChannel } from "@/features/link-cooldown/utils/extract-urls";
import { moderateImageMatches } from "@/features/images/services/image-match.service";
import { Message } from "discord.js";
import { env } from "@/config/env";
import { getCommand } from "@/commands/registry";
import { sendHelpMessage } from "@/commands/help.command";
import { hasPermission } from "@/core/discord/permissions";
import { enforceFileFilter } from "@/features/file-filter";
import { enforceUniqueChannel } from "@/features/unique-channel";
import { enforceLinkCooldown } from "@/features/link-cooldown";
import { enforceLinkNewcomer } from "@/features/link-newcomer";
import { applyLineFilter } from "@/features/line-filter";
import { enforceJobGuard } from "@/features/job-guard";
import { handleModMention } from "@/features/ai-mod";
import { handleChatbot } from "@/features/ai";
import { monitorImages } from "@/features/images";
import { containsImageUrl } from "@/core/discord/moderation";
import { logger } from "@/core/logger";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";
import type { Client } from "discord.js";

async function getTranslationForMessage(
  message: Message,
): Promise<ReturnType<typeof getTranslation>> {
  const guildId = message.guild?.id;
  const lang = guildId ? await LanguageService.getLanguage(guildId) : "es";
  return getTranslation(lang);
}

export async function handleMessageCreate(
  message: Message,
  client: Client,
): Promise<void> {
  if (message.author.bot) return;
  if (await enforceFileFilter(message)) return;

  if (await moderateImageMatches(message)) return;
  if (message.content.startsWith(env.DISCORD_PREFIX)) {
    if (isProjectChannel(message.channel)) {
      if (await enforceLinkNewcomer(message)) return;
      if (await enforceLinkCooldown(message)) return;
    }
    const args = message.content
      .slice(env.DISCORD_PREFIX.length)
      .trim()
      .split(/\s+/);
    const commandName = args.shift()?.toLowerCase();

    try {
      if (
        commandName === "help" ||
        commandName === "h" ||
        commandName === "?"
      ) {
        if (message.member) {
          await sendHelpMessage(message);
        }
        return;
      }

      const command = commandName ? getCommand(commandName) : undefined;
      const t = await getTranslationForMessage(message);

      if (!command) {
        await message.reply(
          t.commands.unknown.replace("{prefix}", env.DISCORD_PREFIX),
        );
        return;
      }

      const canExecute = command.canExecute ?? hasPermission;
      if (command.name !== "eval" && !(await canExecute(message))) {
        await message.reply(command.canExecute ? t.commands.moderator_only : t.commands.whitelist_perms);
        return;
      }

      await command.execute(message, args, env.DISCORD_PREFIX);
    } catch (error) {
      logger.error("Error handling command", error);
      await message.reply(
        "Ocurrió un error al procesar tu comando. / An error occurred.",
      );
    }
    return;
  }

  if (message.guild) {
    await enforceUniqueChannel(message);
    if (await enforceLinkNewcomer(message)) return;
    if (await enforceLinkCooldown(message)) return;
    await applyLineFilter(message, client);
    void enforceJobGuard(message).catch((e) => {
      logger.error("Error in enforceJobGuard", e);
    });
    void handleChatbot(message).catch((e) => {
      logger.error("Error in handleChatbot", e);
    });

    if (message.attachments.size > 0 || containsImageUrl(message.content)) {
      if (await monitorImages(message)) return;
    }
    // A known image has already been handled by the fingerprint filter.
    void handleModMention(message).catch((e) => {
      logger.error("Error in handleModMention", e);
    });
  }
}
