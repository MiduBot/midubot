import type { Attachment, Message, PartialMessage } from "discord.js";
import { appCache } from "@/core/cache";
import { parseUserId } from "@/core/discord/formatters";
import { logger } from "@/core/logger";
import { ModRoleService } from "@/features/ai-mod/services/mod-role.service";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";

const imageExtension = /\.(?:avif|bmp|gif|heic|heif|ico|jfif|jpe?g|jxl|png|apng|svg|tiff?|webp)$/i;
const videoExtension = /\.(?:3gp|3g2|avi|flv|m4v|mkv|mov|mp4|mpeg|mpg|mts|m2ts|ogv|webm|wmv)$/i;
const grantKey = (guildId: string, userId: string) => `allowfile:${guildId}:${userId}`;

function isAllowedMedia(file: Attachment): boolean {
  const mime = file.contentType?.split(";")[0].toLowerCase();
  const hasExtension = file.name?.includes(".");
  if (mime?.startsWith("video/")) return !hasExtension || videoExtension.test(file.name);
  if (mime?.startsWith("image/")) return !hasExtension || imageExtension.test(file.name);
  return !mime && (imageExtension.test(file.name) || videoExtension.test(file.name));
}

export async function canManageFiles(message: Message): Promise<boolean> {
  if (!message.guild) return false;
  const member = message.member ?? await message.guild.members.fetch(message.author.id);
  if (
    member.permissions.has("ManageMessages") ||
    member.permissions.has("ModerateMembers") ||
    member.permissionsIn(message.channelId).has("ManageMessages")
  ) return true;

  const roles = await ModRoleService.list(message.guild.id);
  return roles.some(({ roleId }) => member.roles.cache.has(roleId));
}

export async function handleAllowFileCommand(
  message: Message,
  args: string[],
  prefix: string,
): Promise<void> {
  if (!message.guild) return;
  const guildId = message.guild.id;
  const t = getTranslation(await LanguageService.getLanguage(guildId)).commands;
  const id = args.length === 1 ? parseUserId(args[0]) : null;
  if (!id || !/^\d{17,20}$/.test(id)) {
    await message.reply(t.allowfile_usage.replace("{prefix}", prefix));
    return;
  }
  const target = await message.guild.members.fetch(id).catch(() => null);
  if (!target || target.user.bot) {
    await message.reply(t.allowfile_invalid);
    return;
  }
  appCache.set(grantKey(guildId, id), true, 60_000);
  await message.reply(t.allowfile_granted.replace("{id}", id));
}

/** Stop the message pipeline when a disallowed upload is detected. */
export async function enforceFileFilter(
  message: Message,
  previous?: Message | PartialMessage,
): Promise<boolean> {
  if (!message.guild || message.author.bot || !message.attachments.size) return false;
  let blocked = 0;
  for (const file of message.attachments.values()) {
    if (previous?.attachments.has(file.id) || isAllowedMedia(file)) continue;
    blocked++;
  }
  if (!blocked) return false;

  const key = grantKey(message.guild.id, message.author.id);
  if (blocked === 1 && appCache.has(key)) {
    appCache.delete(key);
    return false;
  }
  try {
    if (await canManageFiles(message)) return false;
  } catch (error) {
    logger.error("Failed to check file moderation permissions", error);
  }
  try {
    await message.delete();
  } catch (error) {
    logger.error(`Failed to remove blocked upload in message ${message.id}`, error);
  }
  return true;
}
