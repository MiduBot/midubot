import { beforeAll, expect, it, mock } from "bun:test";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { getTranslation } from "@/i18n";
import { buildActionCheck } from "@/features/ai-mod/services/check.service";

const client = createClient({ url: "file::memory:" });
const db = drizzle(client);
mock.module("@/db/connection", () => ({ db }));
const { CasesService } = await import("@/features/ai-mod/services/cases.service");

beforeAll(async () => {
  await client.executeMultiple(`
    CREATE TABLE moderation_targets (id INTEGER PRIMARY KEY, guild_id TEXT, action_status TEXT);
    INSERT INTO moderation_targets VALUES (42, 'g', 'succeeded'), (43, 'g', 'undone');
    CREATE TABLE ai_mod_cases (
      id INTEGER PRIMARY KEY, guild_id TEXT, created_at INTEGER, action_taken TEXT,
      moderation_target_id INTEGER, feedback_action TEXT, verdict INTEGER DEFAULT 1,
      confidence REAL DEFAULT 0.95, resolved INTEGER DEFAULT 0, author_id TEXT DEFAULT '123'
    );
    INSERT INTO ai_mod_cases (id,guild_id,created_at,action_taken,moderation_target_id,feedback_action) VALUES
      (1,'g','2024-01-01 00:00:00','delete',NULL,NULL),
      (2,'g',1704153600,'Timeout 24h',NULL,NULL),
      (3,'g',1704240000,'delete+ban',43,'correct'),
      (4,'g','2024-01-04 00:00:00','Timeout 24h',NULL,'correct'),
      (5,'g',1704412800,'Timeout 24h',NULL,NULL),
      (6,'g',1704412800,'delete+timeout',42,NULL),
      (7,'other',1704500000,'delete',NULL,NULL),
      (8,'g',1704500000,'bypass',NULL,NULL),
      (9,'g',1704500000,'none',NULL,NULL);
  `);
  await client.executeMultiple(await Bun.file("../../packages/db/src/migrations/0019_ai_mod_timeout_until.sql").text());
  await client.execute("UPDATE ai_mod_cases SET timeout_until_ms=1900000000000 WHERE id IN (5,6)");
});

it("selects only the five latest guild actions across timestamp formats", async () => {
  const rows = await CasesService.recentActions("g");
  expect(rows.map(row => row.id)).toEqual([6, 5, 4, 3, 2]);
  const check = buildActionCheck(rows, getTranslation("es"), new Map([["123", "test.user_1"]]), true);
  expect(check.content).toContain("Modo autónomo: **activado**");
  expect(check.content).toContain("UTC | @test.user_1 | delete+timeout");
  expect(check.allowedMentions.parse).toEqual([]);
  const off = buildActionCheck(rows, getTranslation("en"), new Map(), false);
  expect(off.content).toContain("Autonomous mode: **off**");
  expect(off.content).toContain("UTC | ID 123 |");
  expect(check.content.match(/^#/gm)).toHaveLength(5);
  expect(check.content).toContain("#6 | 2024-01-05 00:00 UTC");
  expect(check.content).toContain("Revocada");
  const buttons = check.components[0].toJSON().components;
  expect(buttons).toHaveLength(5);
  expect(buttons[0]).toMatchObject({ label: "Revocar #6", custom_id: "modreview_42_undo_1900000000000_check" });
  expect(buttons[1]).toMatchObject({ custom_id: "aimod_5_incorrect_1900000000000_check" });
  expect(buttons.map(b => b.disabled)).toEqual([false, false, true, true, true]);
});
