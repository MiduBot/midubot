import { ChannelType, type Guild, type GuildBasedChannel, type Message } from "discord.js";
import { logger } from "@/core/logger";

export const DAY = 86_400_000;

export async function scanHistory(
  channel: GuildBasedChannel,
  authorId: string,
  cutoff: number,
  visit: (message: Message) => Promise<void>,
) {
  if (!channel.isTextBased() || !channel.viewable) return;
  let before: string | undefined;
  while (true) {
    const page = await channel.messages.fetch({ before, limit: 100, cache: false });
    const oldest = page.last();
    if (!oldest || oldest.id === before) return;
    for (const message of page.values()) {
      if (message.createdTimestamp >= cutoff && message.author.id === authorId) {
        await visit(message);
      }
    }
    if (oldest.createdTimestamp < cutoff || page.size < 100) return;
    before = oldest.id;
  }
}

export async function sweepHistory(
  guild: Guild,
  authorId: string,
  visit: (message: Message) => Promise<void>,
) {
  const cutoff = Date.now() - 7 * DAY;
  const seen = new Set<string>();
  async function scan(channel: GuildBasedChannel) {
    if (seen.has(channel.id)) return;
    seen.add(channel.id);
    try {
      await scanHistory(channel, authorId, cutoff, visit);
    } catch (error) {
      logger.warn(`Image history scan failed in ${channel.id}: ${error}`);
    }
  }

  const channels = await guild.channels.fetch();
  for (const channel of channels.values()) {
    if (channel) await scan(channel);
  }
  const active = await guild.channels.fetchActiveThreads().catch((error) => {
    logger.warn(`Failed to list active threads: ${error}`);
  });
  if (active) for (const thread of active.threads.values()) await scan(thread);

  for (const channel of channels.values()) {
    if (!channel?.viewable || !("threads" in channel)) continue;
    for (const type of ["public", "private"] as const) {
      if (type === "private" && channel.type !== ChannelType.GuildText) continue;
      try {
        const fetchAll =
          type === "private" && !!channel.permissionsFor(guild.client.user)?.has("ManageThreads");
        let before: number | string | undefined;
        while (true) {
          const page = await channel.threads.fetchArchived(
            { type, fetchAll, before, limit: 100 },
            false,
          );
          for (const thread of page.threads.values()) {
            if ((thread.archiveTimestamp ?? cutoff) >= cutoff) await scan(thread);
          }
          const next = page.threads.last()?.archiveTimestamp;
          if (!page.hasMore || !next || next < cutoff || next === before) break;
          const cursor = type === "private" && !fetchAll ? page.threads.last()!.id : next;
          if (cursor === before) break;
          before = cursor;
        }
      } catch (error) {
        logger.warn(`Failed to scan archived threads in ${channel.id}: ${error}`);
      }
    }
  }
}
