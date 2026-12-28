import { beforeEach, expect, it, mock } from "bun:test";
import { createDb } from "@midubot/db";
import { createMockMessage } from "../../mocks/discord";
import { ChannelType } from "discord.js";

const db = createDb({ url: "file::memory:", authToken: "" });
const action = mock(() => {});
const log = mock(async () => {});
mock.module("@/db/connection", () => ({ db }));
mock.module("@/core/discord/permissions", () => ({ hasPermission: async () => false }));
mock.module("@/features/language", () => ({ LanguageService: { getLanguage: async () => "es" } }));
mock.module("@/features/log-channel", () => ({ LogChannelService: { getLogChannel: async () => "logs" } }));
mock.module("@/features/mod-actions", () => ({ ModActionService: { logAction: action } }));

const { enforceLinkCooldown } = await import("@/features/link-cooldown/handlers/enforce.handler");
const migration = new URL("../../../../../packages/db/src/migrations/0005_sad_guardsmen.sql", import.meta.url);
await db.$client.executeMultiple(await Bun.file(migration).text());

beforeEach(async () => {
  await db.$client.execute("DELETE FROM link_cooldown_entries");
  action.mockClear();
  log.mockClear();
});

let nextId = 0;
function project(content: string, userId = "123") {
  const message = createMockMessage({ content });
  Object.assign(message, { id: String(++nextId) });
  const send = mock(async () => ({ delete: async () => {} }));
  Object.assign(message.author, { id: userId });
  Object.assign(message.channel, { name: "proyectos-feedback", send });
  Object.assign(message.guild!.channels, { fetch: async () => ({ type: ChannelType.GuildText, send: log }) });
  return { message, send };
}

it("rejects four occurrences without consuming the first promotion", async () => {
  const { message, send } = project("https://a.dev ".repeat(4));
  expect(await enforceLinkCooldown(message)).toBe(true);
  expect(message.delete).toHaveBeenCalled();
  expect(send).toHaveBeenCalledWith(expect.stringContaining("3 enlaces"));
  expect(action).toHaveBeenCalled();
  expect(log).toHaveBeenCalled();
  expect(await enforceLinkCooldown(project("https://a.dev https://b.dev https://c.dev").message)).toBeUndefined();
  expect(await db.query.linkCooldownEntriesTable.findMany()).toHaveLength(3);
});

it("blocks normalized repeats for 72 hours per author without extending the wait", async () => {
  const post = () => enforceLinkCooldown(project("https://a.dev/demo").message);
  await post();
  const { message, send } = project("https://a.dev/demo/?utm_source=test#home");
  expect(await enforceLinkCooldown(message)).toBe(true);
  expect(send).toHaveBeenCalledWith(expect.stringContaining("<t:"));
  expect(log).toHaveBeenCalled();
  expect(await db.query.linkCooldownEntriesTable.findMany()).toHaveLength(1);
  expect(await enforceLinkCooldown(project("https://a.dev/demo", "456").message)).toBeUndefined();
  await db.$client.execute("UPDATE link_cooldown_entries SET created_at = unixepoch() - 3 * 86400 + 60");
  expect(await post()).toBe(true);
  await db.$client.execute("UPDATE link_cooldown_entries SET created_at = unixepoch() - 3 * 86400");
  expect(await post()).toBeUndefined();
});

it("accepts only one of two simultaneous promotions", async () => {
  const post = () => enforceLinkCooldown(project("https://a.dev/demo").message);
  const results = await Promise.all([post(), post()]);
  expect(results.filter(Boolean)).toHaveLength(1);
  expect(await db.query.linkCooldownEntriesTable.findMany()).toHaveLength(1);
});

it("only records new links on edits but counts the whole message", async () => {
  const original = "https://a.dev";
  const { message } = project(original);
  await enforceLinkCooldown(message);
  Object.assign(message, { content: original + " https://b.dev" });
  expect(await enforceLinkCooldown(message, original)).toBeUndefined();
  expect(await db.query.linkCooldownEntriesTable.findMany()).toHaveLength(2);
  Object.assign(message, { content: (original + " ").repeat(4) });
  expect(await enforceLinkCooldown(message, original)).toBe(true);
});

it("expires historical SQLite text timestamps", async () => {
  await enforceLinkCooldown(project("https://old.dev").message);
  await db.$client.execute("UPDATE link_cooldown_entries SET created_at = datetime('now', '-4 days')");
  expect(await enforceLinkCooldown(project("https://old.dev").message)).toBeUndefined();
});
