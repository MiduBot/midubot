import { afterAll, beforeAll, beforeEach, expect, it, mock } from "bun:test";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import type { Client } from "discord.js";
import * as schema from "@midubot/db/schema";
import { appCache } from "@/core/cache";
import { createMockMember, createMockMessage } from "../../mocks/discord";

const client = createClient({ url: "file::memory:" });
const db = drizzle(client, { schema });
mock.module("@/db/connection", () => ({ db }));
mock.module("@/features/language", () => ({
  LanguageService: { getLanguage: async () => "es" },
}));
mock.module("@/features/ai-mod/services/mod-role.service", () => ({
  ModRoleService: { list: async () => [] },
}));

import { handleMessageCreate } from "@/events/message-create";
import { canManageFiles, enforceFileFilter } from "@/features/file-filter";
import { isFileExempt } from "@/features/file-filter/exemptions";

const guildId = "741237973663612969";
const target = "222222222222222222";
const channelId = "logs";

beforeAll(async () => {
  await client.executeMultiple(`
    CREATE TABLE log_channels (id INTEGER PRIMARY KEY, guild_id TEXT, channel_id TEXT, created_at INTEGER);
    INSERT INTO log_channels (guild_id, channel_id) VALUES ('${guildId}', 'logs');
  `);
  await client.executeMultiple(await Bun.file("../../packages/db/src/migrations/0017_file_exemptions.sql").text());
});
beforeEach(() => appCache.clear());
afterAll(() => client.close());

async function command(args: string, channel = channelId, moderator = true) {
  const msg = createMockMessage({
    guildId, channelId: channel, manageMessages: moderator, content: `m!fileexempt ${args}`,
  });
  Object.assign(msg.guild!.members, { fetch: async (id: string) => createMockMember({ id }) });
  await handleMessageCreate(msg, {} as Client);
  return msg;
}

it("migrates midudev's exemption only for the existing server", async () => {
  expect(await isFileExempt(guildId, "559318171077574667")).toBeTrue();
  expect(await isFileExempt("other", "559318171077574667")).toBeFalse();
});

it("requires both moderator permissions and the configured log channel", async () => {
  await command(`add ${target}`, "general");
  await command(`add ${target}`, channelId, false);
  await command(`add <@&${target}>`);
  expect(await isFileExempt(guildId, target)).toBeFalse();
});

it("persists one exemption per member and revokes it without granting moderation access", async () => {
  const added = await command(`add <@${target}>`);
  await command(`add ${target}`);
  appCache.clear();
  const rows = await db.select().from(schema.fileExemptionsTable);
  expect(rows.filter(row => row.userId === target).map(row => row.addedBy)).toEqual([added.author.id]);
  expect(await isFileExempt("other", target)).toBeFalse();
  const listing = await command("list");
  expect(listing.reply).toHaveBeenCalledWith(expect.objectContaining({
    content: expect.stringContaining(`<@${target}>`),
    allowedMentions: { parse: [], repliedUser: false },
  }));
  const upload = createMockMessage({
    guildId, author: { id: target }, attachments: [{ url: "a.zip", contentType: "application/zip" }],
  });
  Object.assign(upload.guild!.channels, { fetch: async () => null });
  expect(await canManageFiles(upload)).toBeFalse();
  expect(await enforceFileFilter(upload)).toBeFalse();
  await command(`remove ${target}`, "general");
  expect(await isFileExempt(guildId, target)).toBeTrue();
  await command(`remove ${target}`);
  expect(await enforceFileFilter(upload)).toBeTrue();
  expect(upload.delete).toHaveBeenCalledTimes(1);
});
