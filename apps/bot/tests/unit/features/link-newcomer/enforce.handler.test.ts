import { beforeEach, describe, expect, it, mock, vi } from "bun:test";
import { appCache } from "@/core/cache";
import { createMockMessage, createMockTextChannel } from "../../../mocks/discord";

const unlock = mock(async () => {});
const isUnlocked = mock(async () => false);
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
    isUnlocked, unlock,
    getConfig: async () => ({ enabled: true, thresholdMs: 3_600_000 }),
    isNewMember: (joined: number, threshold: number) => Date.now() - joined < threshold,
  },
}));

import { enforceLinkNewcomer } from "@/features/link-newcomer/handlers/enforce.handler";

import { unlockNewcomerLinks } from "@/features/link-newcomer/handlers/unlock.handler";
import type { ButtonInteraction } from "discord.js";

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
    remove.mockClear();
    (log.send as ReturnType<typeof mock>).mockClear();
  });

  it("posts the unlock time once in the channel and logs every deletion", async () => {
    const { message, dm, send, until } = setup();
    await enforceLinkNewcomer(message);
    await enforceLinkNewcomer(message);
    expect(dm).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      content: expect.stringContaining(`<t:${until}:R>** (<t:${until}:F>)`),
      allowedMentions: { parse: [], users: [message.author.id] },
    });
    expect(log.send).toHaveBeenCalledTimes(2);
  });

  it("logs the restriction in order and validates permissions and membership before lifting it", async () => {
    const { message } = setup();
    await enforceLinkNewcomer(message);
    const payload = (log.send as ReturnType<typeof mock>).mock.calls[0][0];
    const fields = payload.embeds[0].fields;
    expect(fields[0].value).toContain(message.author.id);
    expect(fields[1].value).toBe("https://example.com");
    expect(fields[2].value).toContain("<t:");
    let permitted = false;
    const joinedTimestamp = message.member!.joinedTimestamp!;
    let joined = joinedTimestamp + 1;
    const edit = mock(async () => {});
    const interaction = {
      customId: payload.components[0].toJSON().components[0].custom_id,
      guild: { id: message.guildId, members: { fetch: async () => ({ joinedTimestamp: joined }) } },
      client: { user: { id: "bot" } }, user: { id: "reviewer" },
      message: { author: { id: "bot" }, edit },
      memberPermissions: { has: () => permitted },
      deferReply: async () => {}, editReply: async () => {},
    } as unknown as ButtonInteraction;
    await unlockNewcomerLinks(interaction);
    permitted = true;
    await unlockNewcomerLinks(interaction);
    expect(unlock).not.toHaveBeenCalled();
    joined = joinedTimestamp;
    await unlockNewcomerLinks(interaction);
    expect(unlock).toHaveBeenCalledWith(message.guildId, message.author.id, joined, joined + 3600000, "reviewer");
    expect(edit).toHaveBeenCalledWith(expect.objectContaining({ components: [] }));
    isUnlocked.mockResolvedValueOnce(true);
    await enforceLinkNewcomer(message);
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it("deletes the channel warning after exactly one minute", async () => {
    const { message, send } = setup();
    const erase = mock(async () => {});
    send.mockResolvedValueOnce({ delete: erase });
    vi.useFakeTimers();
    try {
      await enforceLinkNewcomer(message);
      vi.advanceTimersByTime(59999);
      expect(erase).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1);
      expect(erase).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("warns a newcomer repeating a link after unlocking without deleting or DMing", async () => {
    const { message, send, dm } = setup();
    Object.assign(message.member!, { joinedTimestamp: Date.now() - 3_700_000 });
    const links = createMockTextChannel({ id: "links" });
    Object.assign(links, { name: "comparte-links" });
    message.guild!.channels.cache.set(links.id, links);
    await enforceLinkNewcomer(message);
    await enforceLinkNewcomer(message);
    expect(send).not.toHaveBeenCalled();
    Object.assign(message, { channelId: "other", content: "https://example.com/?utm_source=test" });
    await enforceLinkNewcomer(message);
    await enforceLinkNewcomer(message);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      content: expect.stringMatching(/<#links>.*#proyectos-feedback/),
    }));
    expect(dm).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("adds guidance during the initial restriction and resets at unlock", async () => {
    const { message, send } = setup();
    await enforceLinkNewcomer(message);
    Object.assign(message, { channelId: "other" });
    await enforceLinkNewcomer(message);
    expect(remove).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenLastCalledWith(expect.objectContaining({
      content: expect.stringContaining("#comparte-links"),
    }));
    Object.assign(message.member!, { joinedTimestamp: Date.now() - 3_700_000 });
    Object.assign(message, { channelId: "third" });
    await enforceLinkNewcomer(message);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it.each([[2, 1], [26, 1], [48, 1], [49, 0]])("checks different links in three channels at age %i hours", async (hours, count) => {
    const { message, send } = setup();
    Object.assign(message.member!, { joinedTimestamp: Date.now() - hours * 3_600_000 });
    for (const id of ["one", "two", "three"]) {
      Object.assign(message, { channelId: id, content: "https://example.com/" + id });
      await enforceLinkNewcomer(message);
    }
    expect(send).toHaveBeenCalledTimes(count);
    expect(remove).not.toHaveBeenCalled();
  });

  it("forgets links after ten minutes", async () => {
    vi.useFakeTimers();
    try {
      const { message, send } = setup();
      Object.assign(message.member!, { joinedTimestamp: Date.now() - 3_700_000 });
      await enforceLinkNewcomer(message);
      vi.advanceTimersByTime(600_001);
      Object.assign(message, { channelId: "other" });
      await enforceLinkNewcomer(message);
      expect(send).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not claim a link was removed when deletion fails", async () => {
    const { message, dm, send } = setup();
    remove.mockResolvedValueOnce(false);
    await enforceLinkNewcomer(message);
    expect(dm).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
});
