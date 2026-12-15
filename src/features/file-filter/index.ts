import { codeBlock, type Attachment, type Message, type PartialMessage } from "discord.js";
import { env } from "@/config/env";
import { parseUserId } from "@/core/discord/formatters";
import { logger } from "@/core/logger";
import { ModRoleService } from "@/features/ai-mod/services/mod-role.service";
import { LanguageService } from "@/features/language";
import { LogChannelService } from "@/features/log-channel";
import { getTranslation } from "@/i18n";
import { isFileExempt } from "./exemptions";
import { endUploadGrant, grantUpload } from "./temporary-grants";

export { handleFileExemptCommand } from "./exemptions";

const imageExtension = /\.(?:avif|bmp|gif|heic|heif|ico|jfif|jpe?g|jxl|png|apng|svg|tiff?|webp)$/i;
const videoExtension = /\.(?:3gp|3g2|avi|flv|m4v|mkv|mov|mp4|mpeg|mpg|mts|m2ts|ogv|webm|wmv)$/i;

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
  const remove = args[0]?.toLowerCase() === "remove";
  const id = args.length === (remove ? 2 : 1) ? parseUserId(args[remove ? 1 : 0]) : null;
  if (!id || !/^\d{17,20}$/.test(id)) {
    await message.reply(t.allowfile_usage.replace("{prefix}", prefix));
    return;
  }
  if (remove) {
    const removed = await endUploadGrant(message.guild, id, "revoked", message.channelId);
    await message.reply({
      content: (removed ? t.allowfile_removed : t.allowfile_inactive).replace("{id}", id),
      allowedMentions: { parse: [], repliedUser: false },
    });
    return;
  }
  const target = await message.guild.members.fetch(id).catch(() => null);
  if (!target || target.user.bot) {
    await message.reply(t.allowfile_invalid);
    return;
  }
  grantUpload(message.guild, id);
  await message.reply(t.allowfile_granted.replace("{id}", id));
}

async function notifyBlockedUpload(message: Message, deleted: boolean): Promise<void> {
  if (!message.guild) return;
  const guildId = message.guild.id;
  const t = getTranslation(await LanguageService.getLanguage(guildId)).fileFilter;
  const userId = message.author.id;
  let noticeUrl: string | undefined;

  try {
    if (message.channel.isSendable()) {
      const notice = await message.channel.send({
        content: `<@${userId}> ${t.notice}`,
        allowedMentions: { users: [userId] },
      });
      noticeUrl = notice.url;
    }
  } catch (error) {
    logger.warn(`Failed to send upload notice for ${message.id}: ${error}`);
  }

  try {
    const logId = await LogChannelService.getLogChannel(guildId);
    if (!logId) return;
    const channel = await message.guild.channels.fetch(logId);
    if (!channel?.isSendable()) return;

    const status = deleted ? t.deleted : t.failed;
    const notice = noticeUrl ? `[${t.viewNotice}](${noticeUrl})` : t.noNotice;
    const original = deleted ? "" : ` · [${t.viewOriginal}](${message.url})`;
    const command = codeBlock(`${env.DISCORD_PREFIX}allowfile <@${userId}>`);
    await channel.send({
      content: `📎 **${status}** · <@${userId}> · <#${message.channelId}>\n${notice}${original}\n\n${t.grantHint}\n${command}`,
      allowedMentions: { parse: [] },
    });
  } catch (error) {
    logger.error(`Failed to log blocked upload for ${message.id}`, error);
  }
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

  if (blocked === 1 && await endUploadGrant(message.guild, message.author.id, "used")) {
    return false;
  }
  try {
    if (await isFileExempt(message.guild.id, message.author.id)) return false;
  } catch (error) {
    logger.error("Failed to check permanent file exemptions", error);
  }
  try {
    if (await canManageFiles(message)) return false;
  } catch (error) {
    logger.error("Failed to check file moderation permissions", error);
  }
  let deleted = false;
  try {
    await message.delete();
    deleted = true;
  } catch (error) {
    logger.error(`Failed to remove blocked upload in message ${message.id}`, error);
  }
  await notifyBlockedUpload(message, deleted);
  return true;
}
