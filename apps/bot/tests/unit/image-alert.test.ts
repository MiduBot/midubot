import { expect, mock, test } from "bun:test";
import type { ButtonInteraction } from "discord.js";

mock.module("@/features/language", () => ({ LanguageService: { getLanguage: async () => "es" } }));
mock.module("@/features/log-channel", () => ({ LogChannelService: {} }));
mock.module("@/features/ai-mod/services/mod-role.service", () => ({ ModRoleService: {} }));
import { undoImageTimeout } from "@/features/images/services/image-alert";

test("only an authorized moderator can undo the original image timeout", async () => {
  const expiry = Date.now() + 60000;
  const timeout = mock(async () => {});
  const edit = mock(async () => {});
  const target = { timeout, communicationDisabledUntilTimestamp: expiry + 1 };
  let authorized = false;
  const interaction = {
    customId: "imageundo:user:" + expiry,
    user: { id: "mod" },
    client: { user: { id: "bot" } },
    message: { components: [], author: { id: "bot" }, edit },
    guild: {
      id: "g",
      ownerId: "mod",
      members: { fetch: async (arg: unknown) => (arg === "mod" ? { id: "mod" } : target) },
    },
    memberPermissions: { has: () => authorized },
    deferReply: async () => {},
    editReply: async () => {},
  } as unknown as ButtonInteraction;
  await undoImageTimeout(interaction);
  authorized = true;
  await undoImageTimeout(interaction);
  expect(timeout).not.toHaveBeenCalled();
  target.communicationDisabledUntilTimestamp = expiry;
  await undoImageTimeout(interaction);
  expect(timeout).toHaveBeenCalledWith(null, expect.any(String));
  expect(edit).toHaveBeenCalledWith(expect.objectContaining({ components: [] }));
});
