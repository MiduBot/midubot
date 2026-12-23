import type { Guild } from "discord.js";
import { ModerationRunsService, type ModerationTargetRow } from "./runs.service";

export async function undoModerationSanction(input: {
  guild: Guild;
  target: Pick<ModerationTargetRow, "id" | "authorId" | "action">;
  timeoutUntil: number;
  reviewerId: string;
}): Promise<{ complete: boolean }> {
  const { guild, target, timeoutUntil, reviewerId } = input;
  const banned = target.action.split("+").includes("ban");
  let complete = true;

  if (timeoutUntil > Date.now()) {
    try {
      const member = await guild.members.fetch({ user: target.authorId, force: true });
      if (member.communicationDisabledUntilTimestamp === timeoutUntil) {
        await member.timeout(null, `ai-mod #${target.id} · ${reviewerId}`);
      } else if (member.isCommunicationDisabled()) {
        complete = false;
      }
    } catch {
      complete = false;
    }
  }

  if (banned) {
    try {
      const ban = await guild.bans.fetch({ user: target.authorId, force: true });
      if (ban.reason === `ai-mod:${guild.id}:${target.id}`) {
        await guild.bans.remove(target.authorId, `ai-mod #${target.id} · ${reviewerId}`);
      } else {
        complete = false;
      }
    } catch {
      complete = false;
    }
  }

  await ModerationRunsService.setTargetAction(
    target.id,
    target.action,
    complete ? "undone" : "undo_partial",
  );
  return { complete };
}
