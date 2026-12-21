import { beforeEach, describe, expect, it, mock } from "bun:test";
import { appCache } from "@/core/cache";
import { createMockMessage, createMockTextChannel } from "../../../mocks/discord";

const remove = mock(async () => true);
const log = createMockTextChannel({ id: "log" });
mock.module("@/core/discord/moderation", () => ({ safeDelete: remove }));
mock.module("@/core/discord/permissions", () => ({ hasPermission: async () => false }));
mock.module("@/core/discord/ignored-channels", () => ({ isIgnored: async () => false }));
mock.module("@/features/language", () => ({ LanguageService: { getLanguage: async () => "es" } }));
mock.module("@/features/log-channel", () => ({ LogChannelService: { getLogChannel: async () => "log" } }));
mock.module("@/features/mod-actions", () => ({ ModActionService: { logAction: mock() } }));
mock.module("@/features/link-cooldown", () => ({ formatDuration: () => "1h" }));
mock.module("@/features/link-newcomer/services/link-newcomer.service", () => ({
  LinkNewcomerService: {
    getConfig: async () => ({ enabled: true, thresholdMs: 3_600_000 }),
    isNewMember: () => true,
  },
}));

import { enforceLinkNewcomer } from "@/features/link-newcomer/handlers/enforce.handler";

function setup() {
  const message = createMockMessage({ content: "https://example.com" });
  const dm = mock(async () => ({}));
  const send = mock(async () => ({ delete: async () => {} }));
  const joined = Date.now() - 600_000;
  Object.assign(message.member!, { joinedTimestamp: joined });
  Object.assign(message.author, { send: dm });
  Object.assign(message.channel, { send });
  Object.assign(message.guild!.channels, { fetch: async () => log });
  return { message, dm, send, until: Math.ceil((joined + 3_600_000) / 1000) };
}

describe("new member link warning", () => {
  beforeEach(() => {
    appCache.clear();
    (log.send as ReturnType<typeof mock>).mockClear();
  });

  it("DMs the exact unlock time once and logs every deletion", async () => {
    const { message, dm, send, until } = setup();
    await enforceLinkNewcomer(message);
    await enforceLinkNewcomer(message);
    expect(dm).toHaveBeenCalledTimes(1);
    expect(dm).toHaveBeenCalledWith(expect.objectContaining({
      content: expect.stringContaining(`<t:${until}:R> (<t:${until}:F>)`),
    }));
    expect(send).not.toHaveBeenCalled();
    expect(log.send).toHaveBeenCalledTimes(2);
  });

  it("mentions only the author when private messages are closed", async () => {
    const { message, dm, send, until } = setup();
    dm.mockRejectedValueOnce(new Error("closed"));
    await enforceLinkNewcomer(message);
    expect(send).toHaveBeenCalledWith({
      content: expect.stringContaining(`<t:${until}:R>`),
      allowedMentions: { parse: [], users: [message.author.id] },
    });
    expect(log.send).toHaveBeenCalledTimes(1);
  });

  it("does not claim a link was removed when deletion fails", async () => {
    const { message, dm, send } = setup();
    remove.mockResolvedValueOnce(false);
    await enforceLinkNewcomer(message);
    expect(dm).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
