import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { Guild } from "discord.js";

const setTargetAction = mock(async (..._args: unknown[]) => {});
mock.module("@/features/ai-moderation/services/runs.service", () => ({
  ModerationRunsService: { setTargetAction },
}));

import { undoModerationSanction } from "@/features/ai-moderation/services/sanction-undo.service";

function makeMember(input: {
  current: number;
  timeout: ReturnType<typeof mock>;
}) {
  return {
    communicationDisabledUntilTimestamp: input.current,
    isCommunicationDisabled: () => true,
    timeout: input.timeout,
  };
}

function makeGuild(input: {
  member?: unknown;
  memberFetch?: ReturnType<typeof mock>;
  banReason?: string;
  remove?: ReturnType<typeof mock>;
}) {
  return {
    id: "g1",
    members: { fetch: input.memberFetch ?? mock(async () => input.member) },
    bans: {
      fetch: mock(async () => ({ reason: input.banReason ?? "" })),
      remove: input.remove ?? mock(async () => {}),
    },
  } as unknown as Guild;
}

beforeEach(() => {
  setTargetAction.mockClear();
});

describe("undoModerationSanction", () => {
  it("removes a matching timeout and marks the target undone", async () => {
    const until = Date.now() + 60_000;
    const timeout = mock(async () => {});
    const guild = makeGuild({ member: makeMember({ timeout, current: until }) });

    const result = await undoModerationSanction({
      guild,
      target: { id: 41, authorId: "offender", action: "delete+timeout" },
      timeoutUntil: until,
      reviewerId: "reviewer",
    });

    expect(result).toEqual({ complete: true });
    expect(timeout).toHaveBeenCalledWith(null, "ai-mod #41 · reviewer");
    expect(setTargetAction).toHaveBeenCalledWith(41, "delete+timeout", "undone");
  });

  it("leaves a replacement timeout in place and marks partial", async () => {
    const until = Date.now() + 60_000;
    const timeout = mock(async () => {});
    const guild = makeGuild({
      member: makeMember({ timeout, current: until + 30_000 }),
    });

    const result = await undoModerationSanction({
      guild,
      target: { id: 41, authorId: "offender", action: "timeout" },
      timeoutUntil: until,
      reviewerId: "reviewer",
    });

    expect(result).toEqual({ complete: false });
    expect(timeout).not.toHaveBeenCalled();
    expect(setTargetAction).toHaveBeenCalledWith(41, "timeout", "undo_partial");
  });

  it("does not touch Discord for an expired timeout", async () => {
    const memberFetch = mock(async () => {
      throw new Error("unexpected member fetch");
    });
    const guild = makeGuild({ memberFetch });

    const result = await undoModerationSanction({
      guild,
      target: { id: 41, authorId: "offender", action: "timeout" },
      timeoutUntil: Date.now() - 60_000,
      reviewerId: "reviewer",
    });

    expect(result).toEqual({ complete: true });
    expect(memberFetch).not.toHaveBeenCalled();
    expect(setTargetAction).toHaveBeenCalledWith(41, "timeout", "undone");
  });

  it("unbans only a ban with this case's reason", async () => {
    const remove = mock(async () => {});
    for (const [reason, expectedCalls] of [["manual", 0], ["ai-mod:g1:41", 1]] as const) {
      setTargetAction.mockClear();
      remove.mockClear();
      const guild = makeGuild({ banReason: reason, remove });

      const result = await undoModerationSanction({
        guild,
        target: { id: 41, authorId: "offender", action: "delete+ban" },
        timeoutUntil: 0,
        reviewerId: "reviewer",
      });

      expect(result).toEqual({ complete: expectedCalls === 1 });
      expect(remove).toHaveBeenCalledTimes(expectedCalls);
      if (expectedCalls) {
        expect(remove).toHaveBeenCalledWith("offender", "ai-mod #41 · reviewer");
      }
      expect(setTargetAction).toHaveBeenCalledWith(
        41,
        "delete+ban",
        expectedCalls ? "undone" : "undo_partial",
      );
    }
  });
});
