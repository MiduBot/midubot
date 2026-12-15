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
    previous.attachments.size === current.attachments.size &&
    current.attachments.every((file) => previous.attachments.has(file.id))
  ) return;

  if (!current.attachments.size && !containsImageUrl(current.content ?? "")) return;
  const message = current.partial ? await current.fetch() : current;
  if (message.author.bot || await enforceFileFilter(message, previous)) return;
  await monitorImages(message);
}
