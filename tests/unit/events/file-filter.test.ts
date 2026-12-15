import { afterEach, beforeEach, describe, expect, it, mock, setSystemTime } from "bun:test";
import type { Client } from "discord.js";
import { createMockMember, createMockMessage, mockVoiceChatAccess } from "../../mocks/discord";
import { createMockDb } from "../../mocks/db";
import { appCache } from "@/core/cache";

const { db, setTableResult } = createMockDb();
mock.module("@/db/connection", () => ({ db }));
mock.module("@/features/images/handlers/monitor.handler", () => ({
  monitorImages: async () => {},
}));

import { handleMessageCreate } from "@/events/message-create";
import { handleMessageUpdate } from "@/events/message-update";
import { enforceFileFilter } from "@/features/file-filter";

const id = "111111111111111111";
const zip = { url: "https://example.org/a.zip", name: "a.zip", contentType: "application/zip" };
const gif = { url: "https://example.org/a.gif", name: "a.GIF", contentType: "image/gif" };
const video = { url: "https://example.org/a.mp4", name: "a.MP4", contentType: "video/mp4" };
const upload = (guildId = "g1") => createMockMessage({ guildId, attachments: [zip] });
const client = {} as Client;

async function grant(manageMessages = true, target = `<@${id}>`) {
  const command = createMockMessage({
    author: { id: "222222222222222222" },
    content: `m!allowfile ${target}`,
    manageMessages,
  });
  Object.assign(command.guild!.members, { fetch: async () => createMockMember({ id }) });
  await handleMessageCreate(command, client);
  return command;
}

describe("file filter", () => {
  beforeEach(() => {
    appCache.clear();
    setTableResult("logChannelsTable", "findFirst", null);
    setTableResult("fileExemptionsTable", "findFirst", null);
    setTableResult("aiModModRolesTable", "findMany", []);
  });
  afterEach(() => setSystemTime());

  function withLogs() {
    const msg = upload();
    const send = mock(async (_payload: { content: string }) => {});
    setTableResult("logChannelsTable", "findFirst", { channelId: "logs" });
    Object.assign(msg.guild!.channels, {
      fetch: async () => ({ isSendable: () => true, send }),
    });
    return { msg, send };
  }

  it("mentions only the uploader and links the notice in the moderation log", async () => {
    const { msg, send } = withLogs();
    const url = "https://discord.com/channels/1/2/3";
    const notice = mock(async () => ({ url }));
    Object.assign(msg.channel, { send: notice });
    await handleMessageUpdate(createMockMessage(), msg);
    expect(notice).toHaveBeenCalledWith({
      content: expect.stringContaining(`<@${id}> Solo se permiten imágenes, GIF y vídeos`),
      allowedMentions: { users: [id] },
    });
    expect(send).toHaveBeenCalledWith({
      content: expect.stringContaining(`[Ver aviso](${url})`),
      allowedMentions: { parse: [] },
    });
    expect(send.mock.calls[0][0].content).toContain(`<#${msg.channelId}>`);
  });

  it("logs the deletion even if the channel cannot receive notices", async () => {
    const { msg, send } = withLogs();
    Object.assign(msg.channel, { isSendable: () => false });
    await enforceFileFilter(msg);
    expect(msg.delete).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].content).toContain("No se pudo enviar el aviso");
  });

  it("links the original when deletion fails", async () => {
    const { msg, send } = withLogs();
    const url = "https://discord.com/channels/1/2/4";
    Object.assign(msg, { url, delete: async () => { throw new Error("Missing permission"); } });
    await enforceFileFilter(msg);
    expect(send.mock.calls[0][0].content).toContain("No se pudo eliminar");
    expect(send.mock.calls[0][0].content).toContain(`[Ver mensaje original](${url})`);
  });

  it("honors stored exemptions even without cached roles, never by display name", async () => {
    setTableResult("fileExemptionsTable", "findFirst", { userId: "559318171077574667" });
    const msg = createMockMessage({ author: { id: "559318171077574667" }, attachments: [zip] });
    Object.assign(msg, { member: null });
    expect(await enforceFileFilter(msg)).toBeFalse();
    expect(msg.delete).not.toHaveBeenCalled();
    setTableResult("fileExemptionsTable", "findFirst", null);
    const other = createMockMessage({ author: { globalName: "midudev" }, attachments: [zip] });
    expect(await enforceFileFilter(other)).toBeTrue();
  });

  it("deletes mixed uploads before processing commands", async () => {
    const msg = createMockMessage({ content: "m!help", attachments: [gif, zip] });
    await handleMessageCreate(msg, client);
    expect(msg.delete).toHaveBeenCalledTimes(1);
    expect(msg.reply).not.toHaveBeenCalled();
  });

  it("filters new and edited uploads in voice chats", async () => {
    const created = upload();
    const edited = upload();
    Object.assign(created.channel, mockVoiceChatAccess());
    Object.assign(edited.channel, mockVoiceChatAccess());
    await handleMessageCreate(created, client);
    await handleMessageUpdate(createMockMessage(), edited);
    expect(created.delete).toHaveBeenCalledTimes(1);
    expect(edited.delete).toHaveBeenCalledTimes(1);
  });

  it("filters files added to an existing message", async () => {
    const msg = upload();
    await handleMessageUpdate(createMockMessage(), msg);
    expect(msg.delete).toHaveBeenCalledTimes(1);
  });

  it("allows images and GIFs, including images without MIME metadata", async () => {
    const msg = createMockMessage({
      attachments: [gif, { url: "x", name: "photo.webp", contentType: null }],
    });
    expect(await enforceFileFilter(msg)).toBeFalse();
    expect(msg.delete).not.toHaveBeenCalled();
  });

  it("allows videos added in edits, including WebM without MIME metadata", async () => {
    const msg = createMockMessage({
      attachments: [video, { url: "x", name: "clip.webm", contentType: null }],
    });
    await handleMessageUpdate(createMockMessage(), msg);
    expect(msg.delete).not.toHaveBeenCalled();
  });

  it("rejects audio, unknown files and mismatched metadata", async () => {
    for (const [name, contentType] of [
      ["a.zip", "video/mp4"], ["a.mp4", "audio/mp4"], ["a.mp3", "audio/mpeg"], ["a.jpg", "application/zip"],
      ["a.png.exe", "image/png"], ["file", null],
    ]) {
      const msg = createMockMessage({ attachments: [{ url: "x", name: name!, contentType }] });
      expect(await enforceFileFilter(msg)).toBeTrue();
      expect(msg.delete).toHaveBeenCalledTimes(1);
    }
  });

  it("exempts moderators and configured moderator roles", async () => {
    expect(await enforceFileFilter(createMockMessage({
      manageMessages: true, attachments: [zip],
    }))).toBeFalse();
    setTableResult("aiModModRolesTable", "findMany", [{ roleId: "mod" }]);
    const msg = upload();
    Object.assign(msg, { member: createMockMember({ roleIds: ["mod"] }) });
    expect(await enforceFileFilter(msg)).toBeFalse();
  });

  it("denies grants from ordinary members and rejects role mentions", async () => {
    await grant(false);
    await grant(true, `<@&${id}>`);
    expect(await enforceFileFilter(upload())).toBeTrue();
  });

  it("allows only one non-image file for the selected member in this server", async () => {
    await grant();
    expect(await enforceFileFilter(upload("g2"))).toBeTrue();
    expect(await enforceFileFilter(createMockMessage({
      author: { id: "333333333333333333" }, attachments: [zip],
    }))).toBeTrue();
    expect(await enforceFileFilter(createMockMessage({ attachments: [gif, video] }))).toBeFalse();
    expect(await enforceFileFilter(createMockMessage({
      attachments: [zip, { ...zip, url: "another" }],
    }))).toBeTrue();
    const allowed = upload();
    expect(await enforceFileFilter(allowed)).toBeFalse();
    const edit = createMockMessage({ content: "edit", attachments: [zip] });
    await handleMessageUpdate(allowed, edit);
    expect(edit.delete).not.toHaveBeenCalled();
    expect(await enforceFileFilter(upload())).toBeTrue();
  });

  it("expires after a minute and accepts a raw member ID", async () => {
    const now = Date.now();
    setSystemTime(now);
    await grant(true, id);
    setSystemTime(now + 59_999);
    expect(await enforceFileFilter(upload())).toBeFalse();
    await grant(true, id);
    setSystemTime(now + 120_000);
    expect(await enforceFileFilter(upload())).toBeTrue();
  });
});
