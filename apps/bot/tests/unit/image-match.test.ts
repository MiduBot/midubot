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
      { name: "campaign", similarity: { isSimilar: true, confidence: value === "target" ? 95 : 94 } },
    ],
  },
}));
mock.module("@/features/mod-actions", () => ({ ModActionService: { logAction: async () => {} } }));

import { moderateImageMatches } from "@/features/images/services/image-match.service";
import { DAY } from "@/features/images/services/image-history";

test("95% triggers timeout and paginated cleanup, 94% does not", async () => {
  const deleted: string[] = [];
  const expiry = Date.now() + DAY;
  const timeout = mock(async () => ({ communicationDisabledUntilTimestamp: expiry }));
  const guild = { id: "g", channels: {} };
  const make = (id: string, url = "target", author = "a", days = 1): Message =>
    ({
      id,
      guild,
      member: { moderatable: true, timeout },
      author: { id: author },
      attachments: new Map([["1", { contentType: "image/png", name: "image-match.png", url }]]),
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
  guild.channels = {
    fetch: async () => new Map([["c", channel]]),
    fetchActiveThreads: async () => ({ threads: new Map() }),
  };
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string) => new Response(url)) as typeof fetch;
  try {
    expect(await moderateImageMatches(make("safe", "clean"))).toBe(false);
    expect(timeout).not.toHaveBeenCalled();
    expect(await moderateImageMatches(make("trigger"))).toBe(true);
    expect(alert).toHaveBeenCalledWith(expect.anything(), "campaign", 95, true, expiry, expect.any(Array));
    expect(timeout).toHaveBeenCalledWith(DAY, expect.any(String));
    await new Promise((resolve) => setImmediate(resolve));
    expect(deleted).toEqual(["trigger", ...first.map((m) => m.id), "match"]);
  } finally {
    globalThis.fetch = original;
  }
});
