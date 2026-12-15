import { afterEach, beforeEach, describe, expect, it, mock, setSystemTime, vi } from "bun:test";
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
const realSetImmediate = setImmediate;
const flushLogs = () => new Promise<void>(resolve => realSetImmediate(resolve));

async function grant(
  manageMessages = true,
  target = `<@${id}>`,
  logSend?: (payload: { content: string }) => Promise<void>,
  channelId?: string,
) {
  const command = createMockMessage({
    author: { id: "222222222222222222" },
    content: `m!allowfile ${target}`,
    manageMessages,
    channelId,
  });
  if (logSend) {
    Object.assign(command.guild!.channels, {
      fetch: async () => ({ isSendable: () => true, send: logSend }),
    });
  }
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
  afterEach(() => {
    vi.useRealTimers();
    setSystemTime();
  });

  function withLogs(msg = upload()) {
    const send = mock(async (_payload: { content: string }) => {});
    setTableResult("logChannelsTable", "findFirst", { channelId: "logs" });
    Object.assign(msg.guild!.channels, {
      fetch: async () => ({ isSendable: () => true, send }),
    });
    return { msg, send };
  }

  it("logs an exempt upload once with a link and no public warning or ping", async () => {
    setTableResult("fileExemptionsTable", "findFirst", { userId: id });
    const { msg, send } = withLogs(createMockMessage({
      attachments: [zip, { ...zip, url: "another.zip" }],
    }));
    const url = "https://discord.com/channels/1/2/3";
    Object.assign(msg, { url });
    const publicSend = mock(async () => {});
    Object.assign(msg.channel, { send: publicSend });
    await handleMessageUpdate(createMockMessage(), msg);
    expect(msg.delete).not.toHaveBeenCalled();
    expect(publicSend).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      content: `📎 **Archivo enviado por un usuario exento** · <@${id}> · <#${msg.channelId}>\n[Ver mensaje original](${url})` +
        "\n\nPara retirar la exención de archivos:\n```\n" +
        `m!fileexempt remove <@${id}>` + "\n```",
      allowedMentions: { parse: [] },
    });
    await enforceFileFilter(msg, msg);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("logs moderator uploads but skips normally allowed media", async () => {
    const { msg, send } = withLogs(createMockMessage({ manageMessages: true, attachments: [zip] }));
    expect(await enforceFileFilter(msg)).toBeFalse();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].content).not.toContain("fileexempt remove");
    const media = withLogs(createMockMessage({ manageMessages: true, attachments: [gif, video] }));
    expect(await enforceFileFilter(media.msg)).toBeFalse();
    expect(media.send).not.toHaveBeenCalled();
  });

  it("logs expiry once after the renewed minute without requiring an upload", async () => {
    vi.useFakeTimers();
    const { send } = withLogs();
    await grant(true, id, send);
    vi.advanceTimersByTime(30_000);
    await grant(true, id, send);
    vi.advanceTimersByTime(30_000);
    await flushLogs();
    expect(send).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000);
    await flushLogs();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({
      content: expect.stringContaining(`<@${id}> para enviar un archivo ha caducado`),
      allowedMentions: { parse: [] },
    });
  });

  it("only lets moderators revoke the grant and never logs expiry afterwards", async () => {
    vi.useFakeTimers();
    const { send } = withLogs();
    await grant(true, id, send);
    await grant(false, `remove <@${id}>`, send);
    expect(send).not.toHaveBeenCalled();
    await grant(true, `remove <@${id}>`, send);
    expect(send.mock.calls[0][0].content).toContain("revocado");
    const again = await grant(true, `remove ${id}`, send);
    expect(again.reply).toHaveBeenCalledWith(expect.objectContaining({
      content: expect.stringContaining("no tiene un permiso temporal activo"),
    }));
    vi.advanceTimersByTime(60_000);
    await flushLogs();
    expect(send).toHaveBeenCalledTimes(1);
    setTableResult("fileExemptionsTable", "findFirst", { userId: id });
    expect(await enforceFileFilter(upload())).toBeFalse();
  });

  it("uses the confirmation as the log when revoked in the log channel", async () => {
    const { msg, send } = withLogs();
    await grant(true, id, send);
    const revoke = await grant(true, `remove ${id}`, send, "logs");
    expect(revoke.reply).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
    expect(await enforceFileFilter(msg)).toBeTrue();
  });

  it("logs a used grant once and cancels its expiry", async () => {
    vi.useFakeTimers();
    const { msg, send } = withLogs();
    await grant(true, id, send);
    expect(await enforceFileFilter(msg)).toBeFalse();
    vi.advanceTimersByTime(60_000);
    await flushLogs();
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].content).toContain(`<@${id}> ha usado`);
  });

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
    const command = send.mock.calls[0][0].content.match(/Para dar permisos durante 1 minuto:\n```\n([^\n]+)\n```$/)?.[1];
    expect(command).toBe(`m!allowfile <@${id}>`);
    const moderator = createMockMessage({ content: command, manageMessages: true });
    Object.assign(moderator.guild!.members, { fetch: async () => createMockMember({ id }) });
    await handleMessageCreate(moderator, client);
    expect(await enforceFileFilter(msg)).toBeFalse();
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
