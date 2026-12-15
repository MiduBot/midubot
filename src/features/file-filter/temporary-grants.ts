import type { Guild } from "discord.js";
import { logger } from "@/core/logger";
import { LanguageService } from "@/features/language";
import { LogChannelService } from "@/features/log-channel";
import { getTranslation } from "@/i18n";

const durationMs = 60_000;
const grants = new Map<string, { expiresAt: number; timer: ReturnType<typeof setTimeout> }>();

export function grantUpload(guild: Guild, userId: string): void {
  const key = `${guild.id}:${userId}`;
  const previous = grants.get(key);
  if (previous) clearTimeout(previous.timer);

  const timer = setTimeout(() => {
    if (grants.get(key)?.timer === timer) {
      void endUploadGrant(guild, userId, "expired");
    }
  }, durationMs);
  timer.unref();
  grants.set(key, { expiresAt: Date.now() + durationMs, timer });
}

/** Claim the grant before any I/O so concurrent uploads cannot both use it. */
export async function endUploadGrant(
  guild: Guild,
  userId: string,
  reason: "expired" | "used" | "revoked",
  replyChannelId?: string,
): Promise<boolean> {
  const key = `${guild.id}:${userId}`;
  const grant = grants.get(key);
  if (!grant) return false;
  grants.delete(key);
  clearTimeout(grant.timer);

  const outcome = Date.now() >= grant.expiresAt ? "expired" : reason;
  try {
    const logId = await LogChannelService.getLogChannel(guild.id);
    // In the log channel the moderator's command reply already records the revocation.
    if (logId && !(outcome === "revoked" && logId === replyChannelId)) {
      const channel = await guild.channels.fetch(logId);
      if (channel?.isSendable()) {
        const t = getTranslation(await LanguageService.getLanguage(guild.id)).fileFilter;
        await channel.send({
          content: t[outcome].replace("{id}", userId),
          allowedMentions: { parse: [] },
        });
      }
    }
  } catch (error) {
    logger.error(`Failed to log upload grant ending for ${key}`, error);
  }
  return outcome !== "expired";
}
