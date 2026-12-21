import type { Message } from "discord.js";
import { hasPermission } from "@/core/discord/permissions";
import { canManageFiles } from "@/features/file-filter";
import { isFileExempt } from "@/features/file-filter/exemptions";

export async function isAiModerationExempt(message: Message): Promise<boolean> {
  // Skip uncached authors when their permissions cannot be verified.
  if (!message.guild || !message.member || message.author.bot || message.webhookId) return true;
  return await canManageFiles(message) ||
    await isFileExempt(message.guild.id, message.author.id) ||
    await hasPermission(message);
}
