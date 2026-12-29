import { expect, test, mock } from "bun:test";
import { Collection, type Message } from "discord.js";

const alert = mock(async () => {});
mock.module("@/features/images/services/image-alert", () => ({ alertImageMatch: alert }));
mock.module("@/features/ai-moderation/services/exemptions.service", () => ({
  isAiModerationExempt: async () => false,
}));
mock.module("@/features/images/services/hash.service", () => ({
  ImageHashService: { fingerprint: async (bytes: Buffer) => bytes.toString() },
}));
mock.module("@/features/images/services/image.service", () => ({
  ImageService: {
    listImages: async () => [{ name: "blocked campaign" }],
    findSimilarImagesByFingerprint: async (_guild: string, value: string) => [
      { name: "campaign", url: "saved", similarity: { isSimilar: true, confidence: value === "target" ? 90 : value === "copy" ? 94 : 89 } },
    ],
  },
}));
mock.module("@/features/mod-actions", () => ({ ModActionService: { logAction: async () => {} } }));

import { moderateImageMatches, queueSavedImageSweep } from "@/features/images/services/image-match.service";
import { DAY } from "@/features/images/services/image-history";

test("90% triggers a timeout and cross-channel cleanup without a mention, 89% does not", async () => {
  const deleted: string[] = [];
  const expiry = Date.now() + DAY;
  const timeout = mock(async () => ({ communicationDisabledUntilTimestamp: expiry }));
  const guild = { id: "g", channels: {} };
  const make = (id: string, urls: string | string[] = "target", author = "a", days = 1): Message =>
    ({
      id,
      content: "",
      guild,
      member: { moderatable: true, timeout },
      author: { id: author },
      attachments: new Map([urls].flat().map((url, index) => [
        String(index), { contentType: "image/png", name: "image-match.png", url },
      ])),
      createdTimestamp: Date.now() - days * DAY,
      async fetch() {
        return this;
      },
      async delete() {
        deleted.push(id);
      },
    }) as unknown as Message;
  const first = Array.from({ length: 100 }, (_, i) => make(String(i)));
  const last = [
    make("other", "target", "b"),
    make("clean", "clean"),
    make("match"),
    make("old", "target", "a", 8),
  ];
  const channel = {
    id: "c",
    viewable: true,
    isTextBased: () => true,
    messages: {
      fetch: async ({ before }: { before?: string }) =>
        new Collection((before ? last : first).map((m) => [m.id, m] as const)),
    },
  };
  const second = {
    ...channel,
    id: "second",
    messages: { fetch: async () => new Collection([["copy", make("copy", "copy")]]) },
  };
  guild.channels = {
    fetch: async () => new Map([["c", channel], ["second", second]]),
    fetchActiveThreads: async () => ({ threads: new Map() }),
  };
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string) => new Response(url)) as typeof fetch;
  try {
    expect(await moderateImageMatches(make("safe", "clean"))).toBe(false);
    expect(timeout).not.toHaveBeenCalled();
    const trigger = make("trigger", ["clean", "clean-2", "clean-3", "target"]);
    expect(await moderateImageMatches(trigger)).toBe(true);
    expect(alert).toHaveBeenCalledWith(expect.anything(), "campaign", 90, true, expiry, expect.any(Array));
    expect(timeout).toHaveBeenCalledWith(DAY, expect.any(String));
    await new Promise((resolve) => setImmediate(resolve));
    expect(deleted).toEqual(["trigger", ...first.map((m) => m.id), "match", "copy"]);
    deleted.length = 0;
    queueSavedImageSweep(make("test").guild!, "a", "saved");
    queueSavedImageSweep(make("test").guild!, "a", "second");
    await Bun.sleep(5200);
    expect(deleted).toEqual([...first.map((m) => m.id), "match", "copy"]);
    expect(timeout).toHaveBeenCalledTimes(1);
  } finally {
    globalThis.fetch = original;
  }
}, 10000);
