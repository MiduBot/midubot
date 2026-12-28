import { ChannelType, type Message } from "discord.js";
import {
  LinkCooldownService,
  formatDuration,
} from "../services/link-cooldown.service";
import { extractUrls, extractUrlsFromMessage, isProjectChannel } from "../utils/extract-urls";
import { hasPermission } from "@/core/discord/permissions";
import { LanguageService } from "@/features/language";
import { LogChannelService } from "@/features/log-channel";
import { getTranslation } from "@/i18n";
import { ModActionService } from "@/features/mod-actions";
import { logger } from "@/core/logger";

const PROJECT_WINDOW_MS = 3 * 86_400_000;
const PROJECT_LINK_LIMIT = 3;

// Serialize the history lookup and insert for overlapping posts from one author.
const pendingPosts = new Map<string, Promise<unknown>>();

async function checkProjectPost<T>(key: string, check: () => Promise<T>): Promise<T> {
  const previous = pendingPosts.get(key) ?? Promise.resolve();
  const current = previous.then(check, check);
  pendingPosts.set(key, current);
  try {
    return await current;
  } finally {
    if (pendingPosts.get(key) === current) pendingPosts.delete(key);
  }
}

export async function enforceLinkCooldown(message: Message, previousContent = ""): Promise<true | void> {
  if (!message.guild) return;
  const guildId = message.guild.id;

  const projects = isProjectChannel(message.channel);
  const saved = await LinkCooldownService.getChannelConfig(
    guildId,
    message.channelId,
  );
  const config = saved?.enabled ? saved : projects ? {
    guildId, channelId: message.channelId, enabled: true,
    mode: "same" as const, maxLinks: 1, windowMs: PROJECT_WINDOW_MS,
  } : null;
  if (!config) return;

  if (await hasPermission(message)) return;

  const urls = projects ? extractUrls(message.content) : extractUrlsFromMessage(message);
  if (urls.length === 0) return;

  const tooMany = projects && urls.length > PROJECT_LINK_LIMIT;
  const previous = new Set(extractUrls(previousContent));
  const added = [...new Set(urls)].filter(url => !previous.has(url));
  if (!tooMany && !added.length) return;
  const check = () => LinkCooldownService.checkAndRecord(
    guildId,
    message.channelId,
    message.author.id,
    added,
    message.id,
    config,
    projects ? PROJECT_WINDOW_MS : undefined,
  );

  const result = tooMany
    ? {
        allowed: false, reason: "message_limit" as const,
        blockedUrl: urls.join("\n"), retryAfterMs: 0,
      }
    : projects
      ? await checkProjectPost(`${message.channelId}:${message.author.id}`, check)
      : await check();

  if (result.allowed) return;

  const lang = await LanguageService.getLanguage(guildId);
  const t = getTranslation(lang);

  ModActionService.logAction(
    guildId,
    "link_cooldown",
    message.author.id,
    null,
    result.reason ?? "cooldown",
    { channelId: message.channelId, count: urls.length, blockedUrl: result.blockedUrl, retryAfterMs: result.retryAfterMs },
  );

  logger.warn(`Link cooldown: user=${message.author.id} channel=${message.channelId} reason=${result.reason} count=${urls.length} deletable=${message.deletable}`);
  try {
    if (message.deletable) await message.delete();
  } catch (e) {
    logger.warn(`Failed to delete link-cooldown message ${message.id}: ${e}`);
  }

  const safeRetryMs = Number.isFinite(result.retryAfterMs ?? 0)
    ? (result.retryAfterMs as number)
    : (config.windowMs ?? 0);
  const retry = projects
    ? `<t:${Math.ceil((Date.now() + safeRetryMs) / 1000)}:F>`
    : formatDuration(safeRetryMs);
  const warnKey = projects && !tooMany ? "blocked_warn_project" : tooMany ? "blocked_warn_count" :
    result.reason === "same_duplicate"
      ? "blocked_warn_same"
      : "blocked_warn_rate";
  const tmpl = t.linkcooldown[warnKey];
  const text = tmpl
    .replace("{user}", message.author.id)
    .replace("{max}", String(PROJECT_LINK_LIMIT))
    .replace("{retry}", retry);

  try {
    if (message.channel.isSendable()) {
      const warn = await message.channel.send(text);
      setTimeout(() => warn.delete().catch((e) => logger.warn(String(e))), projects ? 60_000 : 5000).unref();
    }
  } catch (e) {
    logger.warn(`Failed to send link-cooldown warning: ${e}`);
  }

  try {
    const logChannelId = await LogChannelService.getLogChannel(guildId);
    if (!logChannelId) return true;
    const logChannel = await message.guild.channels.fetch(logChannelId);
    if (!logChannel || logChannel.type !== ChannelType.GuildText) return true;

    const embed = buildLogEmbed(
      message,
      config,
      result.blockedUrl ?? "(unknown)",
      result.reason ?? "same_duplicate",
      safeRetryMs,
      urls.length,
      t,
    );
    await logChannel.send({
      content: t.linkcooldown.log_notice,
      embeds: [embed],
    });
  } catch (e) {
    logger.warn(`Failed to send link-cooldown log: ${e}`);
  }
  return true;
}

function buildLogEmbed(
  message: Message,
  config: { maxLinks: number },
  blockedUrl: string,
  reason: "same_duplicate" | "rate_limit" | "message_limit",
  retryAfterMs: number,
  count: number,
  t: ReturnType<typeof getTranslation>,
) {
  const titleKey = reason === "same_duplicate" ? "same_title" : "rate_title";
  return {
    color: 0xff5500,
    title: (t.linkcooldown as Record<string, string>)[titleKey],
    fields: [
      { name: "user", value: `<@${message.author.id}>`, inline: true },
      { name: "channel", value: `<#${message.channelId}>`, inline: true },
      {
        name: "mode",
        value: reason === "message_limit" ? "message_limit" : reason === "same_duplicate" ? "same" : `any (${config.maxLinks})`,
        inline: true,
      },
      { name: "url", value: blockedUrl.slice(0, 1024), inline: false },
      {
        name: reason === "message_limit" ? "links / max" : "retry_after",
        value: reason === "message_limit" ? `${count} / ${PROJECT_LINK_LIMIT}` : formatDuration(retryAfterMs),
        inline: true,
      },
      {
        name: "message_link",
        value: `[link](${message.url})`,
        inline: true,
      },
    ],
    footer: {
      text: `server=${message.guild?.id} user=${message.author.id}`,
    },
    timestamp: new Date().toISOString(),
  };
}
