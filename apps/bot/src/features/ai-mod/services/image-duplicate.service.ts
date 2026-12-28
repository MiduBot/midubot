import type { Guild, Message } from "discord.js";
import { extractPuffContent } from "@/features/puff";
import { ImageHashService } from "@/features/images";
import { collectModerationChannels } from "@/core/discord/moderation-channels";
import { extractImageUrls } from "@/core/discord/moderation";
import { logger } from "@/core/logger";

const SCAN_MESSAGES_PER_CHANNEL = 50;
const MAX_MATCHES = 100;
const MIN_CHANNELS_TO_FLAG = 3;

export interface ImageDuplicateResult {
  flagged: boolean;
  reason: string;
  channelCount: number;
  matchedMessages: Message[];
}

async function candidateImageUrls(message: Message): Promise<string[]> {
  const content = extractPuffContent(message);
  if (!content || content.kind !== "image" || !content.imageUrls) return [];
  return content.imageUrls;
}

export class ImageDuplicateService {
  /**
   * Scans non-ignored channels for messages whose image dhash matches the
   * candidate's. Flags for cross-channel sweep when the SAME author has the
   * same image in ≥ 3 distinct channels (candidate channel counts as one).
   * Always returns channelCount + matchedMessages for the handler to act.
   */
  static async checkImage(
    guild: Guild,
    candidate: Message,
  ): Promise<ImageDuplicateResult> {
    const urls = await candidateImageUrls(candidate);
    if (urls.length === 0) {
      return { flagged: false, reason: "", channelCount: 0, matchedMessages: [] };
    }

    const targetDhashes = new Set<string>();
    for (const url of urls) {
      try {
        const fp = await ImageHashService.downloadFingerprint(url);
        if (fp) targetDhashes.add(fp.dhash);
      } catch {
        // ignore
      }
    }
    if (targetDhashes.size === 0) {
      return { flagged: false, reason: "", channelCount: 0, matchedMessages: [] };
    }

    const candidateAuthorId = candidate.author.id;
    const matched: Message[] = [];
    const channelIds = new Set<string>([candidate.channelId]);

    const channels = await collectModerationChannels(guild);
    for (const channel of channels) {
      if (matched.length >= MAX_MATCHES) break;
      try {
        const fetched = await channel.messages.fetch({
          limit: SCAN_MESSAGES_PER_CHANNEL,
        });
        for (const [, msg] of fetched) {
          if (matched.length >= MAX_MATCHES) break;
          if (msg.id === candidate.id) continue;
          if (msg.author.id !== candidateAuthorId) continue;
          const msgUrls: string[] = [];
          for (const att of msg.attachments.values()) {
            if (att.contentType?.startsWith("image/")) msgUrls.push(att.url);
          }
          msgUrls.push(...extractImageUrls(msg.content));
          for (const url of msgUrls) {
            try {
              const fp = await ImageHashService.downloadFingerprint(url);
              if (fp && targetDhashes.has(fp.dhash)) {
                channelIds.add(msg.channelId);
                if (matched.length < MAX_MATCHES) matched.push(msg);
                break;
              }
            } catch {
              // ignore
            }
          }
        }
      } catch (e) {
        logger.warn(`image-duplicate: failed to scan channel: ${e}`);
      }
    }

    const channelCount = channelIds.size;
    if (channelCount >= MIN_CHANNELS_TO_FLAG) {
      return {
        flagged: true,
        reason: "imagen spam cross-channel",
        channelCount,
        matchedMessages: matched,
      };
    }
    return {
      flagged: false,
      reason: "",
      channelCount,
      matchedMessages: matched,
    };
  }
}
