import type { Message } from "discord.js";
import { and, eq } from "drizzle-orm";
import { parseUserId } from "@/core/discord/formatters";
import { db } from "@/db/connection";
import { fileExemptionsTable as exemptions } from "@midubot/db/schema";
import { LanguageService } from "@/features/language";
import { LogChannelService } from "@/features/log-channel";
import { getTranslation } from "@/i18n";

const pageSize = 25;

function byMember(guildId: string, userId: string) {
  return and(eq(exemptions.guildId, guildId), eq(exemptions.userId, userId));
}

export async function isFileExempt(guildId: string, userId: string): Promise<boolean> {
  const row = await db.query.fileExemptionsTable.findFirst({
    columns: { userId: true },
    where: byMember(guildId, userId),
  });
  return !!row;
}

export async function handleFileExemptCommand(
  message: Message,
  args: string[],
  prefix: string,
): Promise<void> {
  if (!message.guild) return;
  const guildId = message.guild.id;
  const { fileFilter: t, commands } = getTranslation(await LanguageService.getLanguage(guildId));
  const reply = (content: string) =>
    message.reply({ content, allowedMentions: { parse: [], repliedUser: false } });
  const logId = await LogChannelService.getLogChannel(guildId);
  if (!logId || logId !== message.channelId) {
    await reply(t.logsOnly);
    return;
  }

  const action = args[0]?.toLowerCase();
  const usage = t.usage.replaceAll("{prefix}", prefix);
  if (action === "list" && args.length <= 2) {
    const page = Number(args[1] ?? 1);
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(page * pageSize)) {
      await reply(usage);
      return;
    }
    const rows = await db.select({ userId: exemptions.userId }).from(exemptions)
      .where(eq(exemptions.guildId, guildId)).orderBy(exemptions.userId)
      .limit(pageSize + 1).offset((page - 1) * pageSize);
    const users = rows.slice(0, pageSize).map(row => `<@${row.userId}>`).join(", ");
    const next = rows.length > pageSize ? `\n\`${prefix}fileexempt list ${page + 1}\`` : "";
    await reply(users ? `**${t.exemptUsers}**\n${users}${next}` : t.empty);
    return;
  }

  const userId = args.length === 2 ? parseUserId(args[1]) : null;
  if (!userId || !/^\d{17,20}$/.test(userId) || (action !== "add" && action !== "remove")) {
    await reply(usage);
    return;
  }
  if (action === "remove") {
    const removed = await db.delete(exemptions).where(byMember(guildId, userId)).returning();
    await reply((removed.length ? t.removed : t.notExempt).replace("{id}", userId));
    return;
  }

  const member = await message.guild.members.fetch(userId).catch(() => null);
  if (!member || member.user.bot) {
    await reply(commands.allowfile_invalid);
    return;
  }
  const added = await db.insert(exemptions)
    .values({ guildId, userId, addedBy: message.author.id })
    .onConflictDoNothing().returning();
  await reply((added.length ? t.added : t.alreadyExempt).replace("{id}", userId));
}
