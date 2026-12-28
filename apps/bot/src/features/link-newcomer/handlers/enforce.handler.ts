import { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, type Message, type GuildChannel } from "discord.js";
import { LinkNewcomerService } from "../services/link-newcomer.service";
import { extractUrlsFromMessage } from "@/features/link-cooldown/utils/extract-urls";

import { hasPermission } from "@/core/discord/permissions";
import { isIgnored } from "@/core/discord/ignored-channels";
import { safeDelete } from "@/core/discord/moderation";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";
import { LogChannelService } from "@/features/log-channel";
import { ModActionService } from "@/features/mod-actions";
import { logger } from "@/core/logger";
import { appCache } from "@/core/cache";

const FOLLOW_UP_MS = 48 * 60 * 60_000;
const SPREAD_WINDOW_MS = 10 * 60_000;
const destinations = ["comparte-links", "proyectos-feedback"];

interface LinkAttempt {
  channelId: string;
  time: number;
  urls: string[];
}

function spreadingLinks(message: Message, urls: string[], joinedAt: number, blocked: boolean) {
  // Start fresh at unlock so a rejected attempt never counts against a valid retry.
  const key = `linknewcomer:spread:${message.guildId}:${message.author.id}:${joinedAt}:${blocked}`;
  const now = Date.now();
  const recent = (appCache.get<LinkAttempt[]>(key) ?? [])
    .filter(entry => now - entry.time < SPREAD_WINDOW_MS);
  const links = urls.map(raw => {
    try {
      const url = new URL(raw);
      url.hash = "";
      for (const param of new Set(url.searchParams.keys())) {
        if (/^(utm_|fbclid$|gclid$)/i.test(param)) url.searchParams.delete(param);
      }
      return url.href;
    } catch {
      return raw;
    }
  });
  const otherChannels = recent.filter(entry => entry.channelId !== message.channelId);
  recent.push({ channelId: message.channelId, time: now, urls: links });
  appCache.set(key, recent.slice(-50), SPREAD_WINDOW_MS);
  return new Set(otherChannels.map(entry => entry.channelId)).size >= 2 ||
    otherChannels.some(entry => entry.urls.some(url => links.includes(url)));
}

function destination(message: Message, name: string) {
  for (const channel of message.guild!.channels.cache.values()) {
    if (channel.name === name && !channel.isThread() && channel.isTextBased()) return `<#${channel.id}>`;
  }
  return "#" + name;
}

export async function enforceLinkNewcomer(message: Message): Promise<true | void> {
  if (!message.guild || message.author.bot) return;

  const guildId = message.guild.id;
  const config = await LinkNewcomerService.getConfig(guildId);
  if (!config.enabled) return;

  if (await hasPermission(message)) return;

  const channel = message.channel as GuildChannel;
  if (
    await isIgnored(guildId, {
      id: message.channelId,
      parentId: channel.parentId ?? null,
    })
  ) {
    return;
  }

  const urls = extractUrlsFromMessage(message);
  if (urls.length === 0) return;

  const joinedAt = message.member?.joinedTimestamp;
  if (!joinedAt) return;
  const unlockAt = joinedAt + config.thresholdMs;
  if (Date.now() >= unlockAt + FOLLOW_UP_MS) return;
  const blocked = LinkNewcomerService.isNewMember(joinedAt, config.thresholdMs) &&
    !(await LinkNewcomerService.isUnlocked(guildId, message.author.id, joinedAt, unlockAt));
  const spread = spreadingLinks(message, urls, joinedAt, blocked);
  if (!blocked && !spread) return;

  const lang = await LanguageService.getLanguage(guildId);
  const t = getTranslation(lang);
  const guidance = spread ? t.linknewcomer.spread
    .replace("{links}", destination(message, destinations[0]))
    .replace("{projects}", destination(message, destinations[1])) : "";
  if (!blocked) {
    await notifyMember(message, unlockAt, "🔗 {user} · " + guidance, "spread");
    return;
  }

  const deleted = await safeDelete(message, t.linknewcomer.delete_reason);
  if (!deleted) {
    logger.warn(
      `Link newcomer filter wanted to delete ${message.id} but bot lacks perms`,
    );
    return;
  }

  ModActionService.logAction(
    guildId,
    "link_newcomer",
    message.author.id,
    null,
    t.linknewcomer.delete_reason,
    { thresholdMs: config.thresholdMs, url: urls[0] },
  );

  logger.warn(
    `Link newcomer filter triggered: user=${message.author.id} channel=${message.channelId} thresholdMs=${config.thresholdMs}`,
  );

  await Promise.all([
    notifyMember(
      message,
      unlockAt,
      [t.linknewcomer.warn, guidance].filter(Boolean).join("\n"),
      spread ? "blocked-spread" : "blocked",
    ),
    sendLog(message, joinedAt, unlockAt, urls, t),
  ]);
  return true;
}

const WARNING_LIFETIME_MS = 60_000;

async function notifyMember(message: Message, unlockAt: number, template: string, kind: string): Promise<void> {
  const key = `linknewcomer:warning:${kind}:${message.guildId}:${message.author.id}`;
  if (appCache.has(key)) return;
  if (!message.channel.isSendable()) {
    logger.warn(`Cannot send link-newcomer warning in ${message.channelId}`);
    return;
  }
  appCache.set(key, true, WARNING_LIFETIME_MS);
  try {
    const warning = await message.channel.send({
      content: template
        .replace("{user}", `<@${message.author.id}>`)
        .replaceAll("{until}", String(Math.ceil(unlockAt / 1000))),
      allowedMentions: { parse: [], users: [message.author.id] },
    });
    setTimeout(() => {
      void warning.delete().catch((error) => logger.warn(`Failed to delete link warning: ${error}`));
    }, WARNING_LIFETIME_MS).unref();
  } catch (error) {
    appCache.delete(key);
    logger.warn(`Failed to send link-newcomer warning: ${error}`);
  }
}

async function sendLog(
  message: Message,
  joinedAt: number,
  unlockAt: number,
  urls: string[],
  t: ReturnType<typeof getTranslation>,
): Promise<void> {
  try {
    const guildId = message.guild?.id;
    if (!guildId) return;

    const logChannelId = await LogChannelService.getLogChannel(guildId);
    if (!logChannelId) return;

    const logChannel = await message.guild?.channels.fetch(logChannelId);
    if (!logChannel || logChannel.type !== ChannelType.GuildText) return;

    const embed = {
      color: 0xff5500,
      title: t.linknewcomer.log_title,
      fields: [
        { name: t.linknewcomer.user, value: `<@${message.author.id}> · <#${message.channelId}>` },
        { name: t.linknewcomer.link, value: urls.join("\n").slice(0, 1024) },
        { name: t.linknewcomer.sanction, value: t.linknewcomer.blocked_until
          .replaceAll("{until}", String(Math.ceil(unlockAt / 1000))) },
      ],
      timestamp: new Date().toISOString(),
    };

    await logChannel.send({
      content: t.linknewcomer.log_notice,
      allowedMentions: { parse: [] },
      embeds: [embed],
      components: [new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setStyle(ButtonStyle.Secondary)
          .setLabel(t.linknewcomer.unlock)
          .setCustomId(`linkunlock:${message.author.id}:${joinedAt}:${unlockAt}`),
      )],
    });
  } catch (e) {
    logger.warn(`Failed to send link-newcomer log: ${e}`);
  }
}
