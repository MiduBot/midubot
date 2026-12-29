import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import type { Translations } from "@/i18n";
import type { AttachmentPayload } from "@/features/ai-moderation/services/evidence-files.service";

export function imageControls(images: AttachmentPayload[], t: Translations["monitor"], authorId?: string) {
  const rows: ActionRowBuilder<ButtonBuilder>[] = [];
  const files = images.map((file, index) => {
    const number = index + 1;
    if (index % 5 === 0) rows.push(new ActionRowBuilder<ButtonBuilder>());
    rows[Math.floor(index / 5)].addComponents(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Primary)
        .setLabel(t.save_image + " " + number)
        .setCustomId("saveimage:" + number + (authorId ? ":" + authorId : "")),
    );
    return { attachment: file.attachment, name: number + "-" + file.name };
  });
  return { files, rows };
}
