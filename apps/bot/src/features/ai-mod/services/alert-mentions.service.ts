import { logger } from "@/core/logger";
import { buildPingString } from "./alert-builder.service";
import { ModRoleService } from "./mod-role.service";
import { NotifyTargetsService } from "./notify-targets.service";

export async function alertMentions(guildId: string) {
  const targets = await NotifyTargetsService.list(guildId).catch((error) => {
    logger.warn(`ai-mod: cannot load notification targets for ${guildId}: ${error}`);
    return [];
  });
  const users = new Set<string>();
  const roles = new Set<string>();
  for (const target of targets) {
    if (target.targetType === "user") users.add(target.targetId);
    else if (target.targetId !== guildId) roles.add(target.targetId);
  }
  if (!users.size && !roles.size) {
    const moderators = await ModRoleService.list(guildId).catch((error) => {
      logger.warn(`ai-mod: cannot load moderator roles for ${guildId}: ${error}`);
      return [];
    });
    for (const { roleId } of moderators) {
      if (roleId !== guildId) roles.add(roleId);
    }
  }

  const content = buildPingString([
    ...Array.from(roles, (targetId) => ({ targetId, targetType: "role" as const })),
    ...Array.from(users, (targetId) => ({ targetId, targetType: "user" as const })),
  ]);
  if (!content) logger.warn(`ai-mod: no notify targets or moderator roles for ${guildId}`);
  return {
    content: content || undefined,
    allowedMentions: { parse: [], roles: [...roles], users: [...users] },
  };
}
