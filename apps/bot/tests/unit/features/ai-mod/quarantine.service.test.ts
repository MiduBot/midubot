import { beforeAll, describe, expect, it, mock } from "bun:test";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

const client = createClient({ url: "file::memory:" });
const db = drizzle(client);
mock.module("@/db/connection", () => ({ db }));
const { QuarantineService } = await import("@/features/ai-mod/services/quarantine.service");

beforeAll(async () => {
  await client.executeMultiple(await Bun.file("../../packages/db/src/migrations/0018_ai_mod_quarantine.sql").text());
});

describe("ai-mod quarantine", () => {
  it("initializes the cutoff when db:push created an empty table", async () => {
    await client.execute("DELETE FROM ai_mod_rollout");
    const start = await new QuarantineService().initialize();
    expect(start).toBeGreaterThan(0);
    expect(await new QuarantineService().initialize()).toBe(start);
  });

  it("preserves the rollout date across restarts and skips existing members", async () => {
    const start = await new QuarantineService().initialize();
    const service = new QuarantineService();
    expect(await service.initialize()).toBe(start);
    expect(await service.eligible("g", "u", start - 1)).toBe(false);
    expect(await service.eligible("g", "u", null)).toBe(false);
    expect(await service.eligible("g", "u", start + 1)).toBe(true);
  });

  it("counts messages 4 and 5 across a restart, never 6, independently per guild and user", async () => {
    const first = new QuarantineService();
    for (let i = 1; i <= 4; i++) expect(await first.record("g", "u")).toBe(true);
    const restarted = new QuarantineService();
    expect(await restarted.record("g", "u")).toBe(true);
    expect(await restarted.eligible("g", "u", Date.now())).toBe(false);
    expect(await new QuarantineService().record("g", "u")).toBe(false);
    expect((await client.execute("SELECT message_count FROM ai_mod_quarantine WHERE guild_id='g' AND user_id='u'")).rows[0]?.message_count).toBe(5);
    expect(await restarted.record("g2", "u")).toBe(true);
    expect(await restarted.record("g", "u2")).toBe(true);
  });

  it("admits only five concurrent messages with independent caches", async () => {
    const results = await Promise.all(Array.from({ length: 12 }, () =>
      new QuarantineService().record("burst", "u")));
    expect(results.filter(Boolean)).toHaveLength(5);
  });
});
