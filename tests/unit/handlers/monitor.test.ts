import { describe, it, expect, beforeEach, mock, spyOn } from "bun:test";
import { ChannelType, Collection } from "discord.js";
import { ImageHashService } from "@/features/images/services/hash.service";
import { handleMessageUpdate } from "@/events/message-update";
import { createMockDb } from "../../mocks/db";
import { appCache } from "@/core/cache";
import { createMockMessage } from "../../mocks/discord";

const { db, setQueryResult, setTableResult, clear } = createMockDb();

mock.module("@/db/connection", () => ({ db }));
mock.module("@/core/discord/ignored-channels", () => ({
  isIgnored: async () => false,
  invalidateIgnoredCache: () => {},
}));

import { monitorImages } from "@/features/images/handlers/monitor.handler";

const download = spyOn(ImageHashService, "downloadFingerprint");

describe("monitorImages", () => {
  beforeEach(() => {
    clear();
    appCache.clear();
    setTableResult("whitelistsTable", "findMany", []);
    download.mockClear();
    download.mockResolvedValue({
      dhash: "0".repeat(64),
      phash: "",
      ahash: "",
      colorSig: "",
      width: 1,
      height: 1,
    });
  });

  function registerImage() {
    setTableResult("imagesTable", "findMany", [
      { hash: "0".repeat(64), name: "spam", url: "https://example.com/spam.png" },
    ]);
  }

  it("ignores preview updates with unchanged content and attachment IDs", async () => {
    registerImage();
    const makeMessage = () => Object.assign(createMockMessage(), {
      attachments: new Collection([
        ["a", { id: "a", url: "https://x.com/a.png", contentType: "image/png" }],
      ]),
    });
    await handleMessageUpdate(makeMessage(), makeMessage());
    expect(download).not.toHaveBeenCalled();
  });

  it("deletes once when an edit adds matching images without a log channel", async () => {
    registerImage();
    const msg = createMockMessage({
      attachments: [{ url: "https://x.com/a.png" }, { url: "https://x.com/b.png" }],
    });
    await handleMessageUpdate(createMockMessage(), msg);
    expect(msg.delete).toHaveBeenCalledTimes(1);
    expect(download).toHaveBeenCalledTimes(1);
  });

  it("deletes even when the configured log channel is gone", async () => {
    registerImage();
    setTableResult("logChannelsTable", "findFirst", { channelId: "gone" });
    const msg = createMockMessage({ attachments: [{ url: "https://x.com/a.png" }] });
    Object.assign(msg.guild!.channels, { fetch: async () => null });
    await monitorImages(msg);
    expect(msg.delete).toHaveBeenCalledTimes(1);
  });

  it("reports failure when channel permissions prevent deletion", async () => {
    registerImage();
    setTableResult("logChannelsTable", "findFirst", { channelId: "log" });
    const msg = createMockMessage({
      deletable: false,
      attachments: [{ url: "https://x.com/a.png" }],
    });
    const send = mock(async (_payload: { content: string }) => {});
    Object.assign(msg.guild!.channels, {
      fetch: async () => ({ type: ChannelType.GuildText, send }),
    });
    await monitorImages(msg);
    expect(msg.delete).not.toHaveBeenCalled();
    expect(send.mock.calls[0][0].content).toContain("No se pudo eliminar");
  });

  it("returns when not in a guild", async () => {
    const msg = createMockMessage({ guildId: null });
    await monitorImages(msg);
  });

  it("returns when no images configured", async () => {
    setQueryResult("findMany", []);
    const msg = createMockMessage({
      attachments: [{ url: "https://x.com/i.png" }],
    });
    await monitorImages(msg);
  });

  it("skips non-image attachments", async () => {
    setQueryResult("findMany", []);
    const msg = createMockMessage({
      attachments: [
        { url: "https://x.com/file.txt", contentType: "text/plain" },
      ],
    });
    await monitorImages(msg);
  });

  it("returns when message has no images", async () => {
    setQueryResult("findMany", [
      {
        id: 1,
        guildId: "g1",
        hash: "abc",
        phash: null,
        ahash: null,
        colorSig: null,
        width: null,
        height: null,
        url: "u",
        name: "n",
      },
    ]);
    const msg = createMockMessage({ content: "no image here" });
    await monitorImages(msg);
  });
});
