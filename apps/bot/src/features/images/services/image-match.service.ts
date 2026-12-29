import { prepareEvidenceFiles } from "@/features/ai-moderation/services/evidence-files.service";
import { alertImageMatch } from "./image-alert";
import type { Guild, Message } from "discord.js";
import { logger } from "@/core/logger";
import { isAiModerationExempt } from "@/features/ai-moderation/services/exemptions.service";
import { ModActionService } from "@/features/mod-actions";
import { ImageHashService } from "./hash.service";
import { ImageService } from "./image.service";
import { DAY, sweepHistory } from "./image-history";
import { isBlockedImageMatch } from "./image-match-policy";

const reason = "High-confidence match with a blocked image";
const sweeps = new Set<string>();
function sources(message: Message) {
  const urls = new Set<string>();
  for (const file of message.attachments.values()) {
    if (file.contentType?.startsWith("image/"))
      urls.add(
        file.size > 8 * 1024 * 1024 && file.proxyURL
          ? file.proxyURL + (file.proxyURL.includes("?") ? "&" : "?") + "width=1024&height=1024"
          : file.url,
      );
  }
  for (const embed of message.embeds ?? []) {
    const proxy = embed.image?.proxyURL ?? embed.thumbnail?.proxyURL;
    if (proxy && embed.url && message.content.includes(embed.url) && embed.data?.type === "image")
      urls.add(proxy);
  }
  return urls;
}

async function matches(url: string, guildId: string, saved?: Set<string>) {
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`Image download HTTP ${response.status}`);
  const image = Buffer.from(await response.arrayBuffer());
  const fingerprint = await ImageHashService.fingerprint(image);
  const similar = await ImageService.findSimilarImagesByFingerprint(guildId, fingerprint);
  return similar.find(
    (match) => (!saved || saved.has(match.url)) && isBlockedImageMatch(match),
  );
}

async function detected(candidate: Message, guildId: string, saved?: Set<string>) {
  for (const url of sources(candidate)) {
    try {
      const match = await matches(url, guildId, saved);
      if (match) return match;
    } catch (error) {
      logger.warn(`Image check failed for ${candidate.id}: ${error}`);
    }
  }
  return false;
}

async function remove(target: Message) {
  try {
    await target.delete();
    return true;
  } catch (error) {
    logger.warn(`Failed to delete ${target.id}: ${error}`);
    return false;
  }
}

// Group consecutive saves from a multi-attachment alert into one history scan.
const pending = new Map<string, { urls: Set<string>; timer: ReturnType<typeof setTimeout> }>();

export function queueSavedImageSweep(guild: Guild, authorId: string, url: string) {
  const key = guild.id + ":" + authorId;
  const previous = pending.get(key);
  if (previous) clearTimeout(previous.timer);
  const urls = previous?.urls ?? new Set<string>();
  urls.add(url);
  const timer = setTimeout(() => {
    pending.delete(key);
    void sweepHistory(guild, authorId, async (candidate) => {
      if (!sources(candidate).size || await isAiModerationExempt(candidate)) return;
      if (await detected(candidate, guild.id, urls)) await remove(candidate);
    }).catch((error) => logger.warn(`Saved image sweep failed for ${key}: ${error}`));
  }, 5000);
  pending.set(key, { urls, timer });
}

export async function moderateImageMatches(message: Message): Promise<boolean> {
  const { guild, member, author } = message;
  if (!guild || !member || !sources(message).size) return false;
  try {
    if (await isAiModerationExempt(message)) return false;
    if (!(await ImageService.listImages(guild.id)).length) return false;
    const edited = message.editedTimestamp;
    const attachments = [...message.attachments.keys()];
    const match = await detected(message, guild.id);
    if (!match) return false;
    const current = await message.fetch(true);
    if (
      current.editedTimestamp !== edited ||
      current.attachments.size !== attachments.length ||
      attachments.some((id) => !current.attachments.has(id))
    )
      return false;
    const files = await prepareEvidenceFiles(
      [...sources(current)].map((url, index) => {
        const file = [...current.attachments.values()].find((item) => item.url === url);
        return {
          url,
          name: file?.name ?? "image-" + (index + 1) + ".png",
          contentType: file?.contentType ?? "image/png",
        };
      }),
      fetch,
      10,
    );
    const deleted = await remove(current);
    const key = guild.id + ":" + author.id;
    if (sweeps.has(key)) return true;
    sweeps.add(key);
    const until = Date.now() + DAY;
    let appliedUntil = 0;
    let timedOut = (member.communicationDisabledUntilTimestamp ?? 0) >= until;
    if (!timedOut && member.moderatable) {
      timedOut = await member
        .timeout(DAY, reason)
        .then((updated) => {
          appliedUntil = updated.communicationDisabledUntilTimestamp ?? 0;
          return true;
        })
        .catch((error) => {
          logger.warn(`Timeout failed for ${author.id}: ${error}`);
          return false;
        });
    }
    void alertImageMatch(
      message,
      match.name,
      match.similarity.confidence,
      deleted,
      appliedUntil,
      files,
    ).catch((error) => logger.error("Image alert failed", error));
    void ModActionService.logAction(guild.id, "image_duplicate", author.id, null, reason, {
      messageId: message.id,
      deleted,
      timedOut,
    });
    void sweepHistory(guild, author.id, async (candidate) => {
      if (deleted && candidate.id === message.id) return;
      if (await detected(candidate, guild.id)) await remove(candidate);
    })
      .catch((error) => logger.warn(`Image sweep failed: ${error}`))
      .finally(() => sweeps.delete(key));
    return true;
  } catch (error) {
    logger.warn(`Image moderation failed for ${message.id}: ${error}`);
    return false;
  }
}
