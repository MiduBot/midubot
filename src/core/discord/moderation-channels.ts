import {
  ChannelType,
  type Guild,
  type GuildBasedChannel,
  type NewsChannel,
  type TextChannel,
  type VoiceChannel,
} from "discord.js";
import { isIgnored } from "./ignored-channels";
import { logger } from "@/core/logger";

export type ModerationChannel = TextChannel | NewsChannel | VoiceChannel;

export function canScanVoiceChat(channel: GuildBasedChannel): channel is VoiceChannel {
  return channel.type === ChannelType.GuildVoice &&
    channel.viewable &&
    !!channel.permissionsFor(channel.client.user)?.has(["Connect", "ReadMessageHistory"]);
}

export async function collectModerationChannels(guild: Guild): Promise<ModerationChannel[]> {
  const channels: ModerationChannel[] = [];
  try {
    const fetched = await guild.channels.fetch();
    for (const channel of fetched.values()) {
      if (!channel?.viewable) continue;
      if (
        channel.type !== ChannelType.GuildText &&
        channel.type !== ChannelType.GuildAnnouncement &&
        !canScanVoiceChat(channel)
      ) continue;
      if (await isIgnored(guild.id, channel)) continue;
      channels.push(channel);
    }
  } catch (error) {
    logger.warn(`Failed to list moderation channels in ${guild.id}: ${error}`);
  }
  return channels;
}
