import { enforceLinkCooldown } from "@/features/link-cooldown";
import { isProjectChannel } from "@/features/link-cooldown/utils/extract-urls";
import { enforceLinkNewcomer } from "@/features/link-newcomer";
import { moderateImageMatches } from "@/features/images/services/image-match.service";
import type { Message, PartialMessage } from "discord.js";
import { containsImageUrl } from "@/core/discord/moderation";
import { monitorImages } from "@/features/images";
import { enforceFileFilter } from "@/features/file-filter";

export async function handleMessageUpdate(
  previous: Message | PartialMessage,
  current: Message | PartialMessage,
): Promise<void> {
  if (!current.guild || current.author?.bot) return;

  if (
    !previous.partial &&
    previous.content === current.content &&
    previous.embeds?.length === current.embeds?.length &&
    previous.attachments.size === current.attachments.size &&
    current.attachments.every((file) => previous.attachments.has(file.id))
  ) return;

  if (isProjectChannel(current.channel) && previous.content !== current.content) {
    const edited = current.partial ? await current.fetch() : current;
    if (edited.author.bot || await enforceLinkNewcomer(edited)) return;
    if (await enforceLinkCooldown(edited, previous.content ?? "")) return;
  }

  if (!current.attachments.size && !current.embeds?.length && !containsImageUrl(current.content ?? "")) return;
  const message = current.partial ? await current.fetch() : current;
  if (message.author.bot || await enforceFileFilter(message, previous)) return;
  if (await moderateImageMatches(message)) return;
  await monitorImages(message);
}
