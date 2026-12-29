import { beforeEach, describe, expect, it, mock } from "bun:test";
import { createMockMessage, createMockMember } from "../../../mocks/discord";

const safeDeleteMock = mock(async (message: { delete: () => Promise<unknown> }) => {
  await message.delete();
  return true;
});
const safeTimeoutMock = mock(async (member: { timeout: (duration: number, reason?: string) => Promise<unknown> }, duration: number, _reason: string, applied: (until: number) => void) => {
  applied(1900000000000);
  await member.timeout(duration);
  return true;
});
mock.module("@/core/discord/moderation", () => ({
  safeDelete: safeDeleteMock,
  safeTimeout: safeTimeoutMock,
}));

const bypassMock = mock(async () => false);
mock.module("@/features/ai-mod/services/selfpromo-bypass.service", () => ({
  SelfpromoBypassService: { isBypass: bypassMock },
}));

const insertCaseMock = mock(async () => 1);
mock.module("@/features/ai-mod/services/cases.service", () => ({
  CasesService: { insert: insertCaseMock },
}));

const prepareEvidenceFilesMock = mock(async () => []);
mock.module("@/features/ai-moderation/services/evidence-files.service", () => ({
  prepareEvidenceFiles: prepareEvidenceFilesMock,
}));

const logSendMock = mock(async () => ({}));
mock.module("@/features/log-channel", () => ({
  LogChannelService: { getLogChannel: mock(async () => "log-1") },
}));
mock.module("@/features/language", () => ({
  LanguageService: { getLanguage: mock(async () => "es") },
}));
const notifyList = mock(async (): Promise<{ targetId: string; targetType: string }[]> => []);
mock.module("@/features/ai-mod/services/notify-targets.service", () => ({
  NotifyTargetsService: { list: notifyList },
}));
mock.module("@/features/ai-mod/services/mod-role.service", () => ({
  ModRoleService: { list: async () => [{ roleId: "mods" }, { roleId: "mods" }, { roleId: "g1" }] },
}));

const coordinateDeleteMock = mock(async (_input: unknown, effect: () => Promise<boolean>) => ({
  executed: true,
  status: (await effect()) ? "succeeded" : "failed",
  error: null,
}));
const coordinateTimeoutMock = mock(async (_input: unknown, effect: () => Promise<boolean>) => ({
  executed: true,
  status: (await effect()) ? "succeeded" : "failed",
  error: null,
}));
const coordinateBanMock = mock(async (_input: unknown, effect: () => Promise<boolean>) => ({
  executed: true,
  status: (await effect()) ? "succeeded" : "failed",
  error: null,
}));
mock.module("@/features/ai-moderation", () => ({
  ModerationActionCoordinator: {
    ban: coordinateBanMock,
    delete: coordinateDeleteMock,
    timeout: coordinateTimeoutMock,
  },
  ModerationRunsService: {
    setTargetAction: mock(async () => {}),
  },
}));

import { enforceAiModDecision } from "@/features/ai-mod/services/moderation-enforcement.service";

const evaluations = {
  primary: {
    status: "ok" as const,
    evaluation: {
      outcome: "violation" as const,
      confidence: 0.95,
      targets: [],
      reason: "spam",
    },
  },
  judge: {
    status: "ok" as const,
    evaluation: {
      outcome: "violation" as const,
      confidence: 0.95,
      targets: [],
      reason: "spam",
    },
  },
  primaryGeneration: null,
  judgeGeneration: null,
};

function setup() {
  const member = createMockMember({ id: "author-1", moderatable: true });
  (member as unknown as { isCommunicationDisabled: () => boolean }).isCommunicationDisabled = () => false;
  const report = createMockMessage({ guildId: "g1" });
  report.guild!.members.fetch = mock(async () => member);
  report.guild!.channels.fetch = mock(async () => ({
    type: 0,
    permissionsFor: () => ({ has: () => true }),
    send: logSendMock,
  }) as never);
  const target1 = createMockMessage({ id: "target-1", author: { id: "author-1" }, content: "spam one" });
  const target2 = createMockMessage({ id: "target-2", author: { id: "author-1" }, content: "spam two" });
  const messagesByIndex = new Map([[0, target1], [1, target2]]);
  return { report, target1, target2, messagesByIndex };
}

beforeEach(() => {
  safeDeleteMock.mockClear();
  safeTimeoutMock.mockClear();
  bypassMock.mockClear();
  bypassMock.mockImplementation(async () => false);
  insertCaseMock.mockClear();
  insertCaseMock.mockImplementation(async () => 1);
  prepareEvidenceFilesMock.mockClear();
  logSendMock.mockClear();
  coordinateDeleteMock.mockClear();
  coordinateDeleteMock.mockImplementation(async (_input: unknown, effect: () => Promise<boolean>) => ({
    executed: true,
    status: (await effect()) ? "succeeded" : "failed",
    error: null,
  }));
  coordinateTimeoutMock.mockClear();
  coordinateTimeoutMock.mockImplementation(async (_input: unknown, effect: () => Promise<boolean>) => ({
    executed: true,
    status: (await effect()) ? "succeeded" : "failed",
    error: null,
  }));
});

describe("enforceAiModDecision", () => {
  for (const count of [2, 4]) for (const code of [10008, 50013, 0]) {
    it(`verifies one deletion for ${count} images (Discord code ${code})`, async () => {
      const { report } = setup();
      const target = createMockMessage({
        id: "images", content: "", author: { id: "author-1" },
        attachments: Array.from({ length: count }, (_, i) => ({
          url: "https://cdn.test/" + i, contentType: "image/png",
        })),
      });
      target.fetch = mock(async () => {
        if (code) throw { code };
        return target;
      }) as typeof target.fetch;
      await enforceAiModDecision({
        report, runId: 11, evaluations,
        targetIdsByCandidate: new Map([[0, 101]]),
        messagesByIndex: new Map([[0, target]]),
        adjudication: {
          kind: "auto_violation", reason: "agreement_violation",
          targets: [{ candidateIndex: 0, label: "malicious" }],
        },
      });
      expect(target.delete).toHaveBeenCalledTimes(1);
      expect(target.fetch).toHaveBeenCalledWith(true);
      expect(JSON.stringify(logSendMock.mock.calls)).toContain(
        code === 10008 ? "Mensaje eliminado" : "Borrado sin confirmar",
      );
    });
  }
  it("deletes each target and times out each author once", async () => {
    const { report, target1, target2, messagesByIndex } = setup();

    await enforceAiModDecision({
      report,
      runId: 11,
      targetIdsByCandidate: new Map([[0, 101], [1, 102]]),
      messagesByIndex,
      adjudication: {
        kind: "auto_violation",
        targets: [
          { candidateIndex: 0, label: "malicious" },
          { candidateIndex: 1, label: "malicious" },
        ],
        reason: "agreement_violation",
      },
      evaluations,
    });

    expect(coordinateDeleteMock).toHaveBeenCalledTimes(2);
    expect(coordinateTimeoutMock).toHaveBeenCalledTimes(1);
    expect(target1.delete).toHaveBeenCalledTimes(1);
    expect(target2.delete).toHaveBeenCalledTimes(1);
    expect(insertCaseMock).toHaveBeenCalledTimes(2);
    expect(logSendMock).toHaveBeenCalledTimes(2);
    expect(report.guild!.channels.fetch).toHaveBeenCalledWith("log-1");
    expect(logSendMock).toHaveBeenCalledWith(expect.objectContaining({
      content: "<@&mods>",
      allowedMentions: { parse: [], roles: ["mods"], users: [] },
    }));
    const alerts = JSON.stringify(logSendMock.mock.calls);
    expect(alerts).toContain("modreview_101_undo_1900000000000");
    expect(alerts).toContain("modreview_102_undo_0");
  });

  it("marks the ban with its case and skips timeout for a confirmed repeat offender", async () => {
    notifyList.mockResolvedValueOnce([
      { targetType: "role", targetId: "staff" },
      { targetType: "user", targetId: "admin" },
    ]);
    const { report, target1 } = setup();
    const ban = mock(async () => {});
    report.guild!.members.fetch = mock(async () => ({
      bannable: true, isCommunicationDisabled: () => false, ban,
    })) as never;
    await enforceAiModDecision({
      report, runId: 11, banRepeatOffender: true,
      targetIdsByCandidate: new Map([[0, 101]]), messagesByIndex: new Map([[0, target1]]),
      adjudication: {
        kind: "auto_violation", targets: [{ candidateIndex: 0, label: "malicious" }],
        reason: "agreement_violation",
      },
      evaluations,
    });
    expect(ban).toHaveBeenCalledWith({ reason: "ai-mod:g1:101" });
    expect(coordinateTimeoutMock).not.toHaveBeenCalled();
    expect(insertCaseMock).toHaveBeenCalledWith(expect.objectContaining({ actionTaken: "delete+ban" }));
    expect(logSendMock).toHaveBeenCalledWith(expect.objectContaining({
      content: "<@&staff> <@admin>",
      allowedMentions: { parse: [], roles: ["staff"], users: ["admin"] },
    }));
  });

  it("falls back to a text log with a safe moderator ping when the card fails", async () => {
    const { report, target1 } = setup();
    target1.content = "@everyone <@123> spam";
    notifyList.mockRejectedValueOnce(new Error("notify unavailable"));
    logSendMock.mockRejectedValueOnce(new Error("card rejected"));
    await enforceAiModDecision({
      report, runId: 11,
      targetIdsByCandidate: new Map([[0, 101]]), messagesByIndex: new Map([[0, target1]]),
      adjudication: {
        kind: "auto_violation", targets: [{ candidateIndex: 0, label: "malicious" }],
        reason: "agreement_violation",
      },
      evaluations,
    });
    expect(logSendMock).toHaveBeenCalledTimes(2);
    expect(logSendMock).toHaveBeenLastCalledWith(expect.objectContaining({
      content: expect.stringContaining("<@&mods>\nai-mod #101 · delete + timeout"),
      allowedMentions: { parse: [], roles: ["mods"], users: [] },
    }));
    expect(JSON.stringify(logSendMock.mock.calls[1])).not.toContain("@everyone");
    expect(target1.delete).toHaveBeenCalledTimes(1);
  });

  it.each([[0.95, 1, 1], [0.94, 1, 0], [0.95, 48, 0]])(
    "checks confidence %f and existing timeout of %i hours before extending",
    async (confidence, hours, calls) => {
      const { report, target1 } = setup();
      const member = createMockMember({ id: "author-1", moderatable: true });
      Object.assign(member, {
        isCommunicationDisabled: () => true,
        communicationDisabledUntilTimestamp: Date.now() + hours * 3600000,
      });
      report.guild!.members.fetch = mock(async () => member);
      const targets = [{ candidateIndex: 0, label: "malicious" as const, evidence: [] }];
      const attempt = { status: "ok" as const, evaluation: {
        ...evaluations.primary.evaluation, confidence, targets,
      }};
      await enforceAiModDecision({
        report, runId: 11,
        targetIdsByCandidate: new Map([[0, 101]]),
        messagesByIndex: new Map([[0, target1]]),
        adjudication: { kind: "temporary_action", targets, reason: "temporary_agreement" },
        evaluations: { ...evaluations, primary: attempt, judge: attempt },
      });
      expect(safeTimeoutMock).toHaveBeenCalledTimes(calls);
      if (calls) expect(safeTimeoutMock.mock.calls[0]?.[1]).toBe(86400000);
    },
  );

  it("uses one-hour timeout for temporary actions", async () => {
    const { report, target1 } = setup();

    await enforceAiModDecision({
      report,
      runId: 11,
      targetIdsByCandidate: new Map([[0, 101]]),
      messagesByIndex: new Map([[0, target1]]),
      adjudication: {
        kind: "temporary_action",
        targets: [{ candidateIndex: 0, label: "malicious" }],
        reason: "single_strong_signal",
      },
      evaluations,
    });

    expect(coordinateTimeoutMock.mock.calls[0]?.[0]).toEqual(expect.objectContaining({
      durationMs: 60 * 60 * 1000,
    }));
    expect(prepareEvidenceFilesMock).toHaveBeenCalled();
    expect(logSendMock).toHaveBeenCalled();
    expect(JSON.stringify(logSendMock.mock.calls[0]?.[0])).toContain("modreview_101_confirm");
  });

  it("does not act on review decisions", async () => {
    const { report, target1, messagesByIndex } = setup();

    await enforceAiModDecision({
      report,
      runId: 11,
      targetIdsByCandidate: new Map([[0, 101]]),
      messagesByIndex,
      adjudication: { kind: "review", targets: [], reason: "target_conflict" },
      evaluations,
    });

    expect(coordinateDeleteMock).not.toHaveBeenCalled();
    expect(coordinateTimeoutMock).not.toHaveBeenCalled();
    expect(target1.delete).not.toHaveBeenCalled();
  });

  it("bypasses eligible self-promo without deleting or timing out", async () => {
    bypassMock.mockImplementation(async () => true);
    const { report, target1, messagesByIndex } = setup();
    target1.content = "mira mi canal https://youtube.com/watch?v=1";

    await enforceAiModDecision({
      report,
      runId: 11,
      targetIdsByCandidate: new Map([[0, 101]]),
      messagesByIndex,
      adjudication: {
        kind: "auto_violation",
        targets: [{ candidateIndex: 0, label: "selfpromo" }],
        reason: "agreement_violation",
      },
      evaluations,
    });

    expect(bypassMock).toHaveBeenCalledWith("g1", target1.channelId);
    expect(coordinateDeleteMock).not.toHaveBeenCalled();
    expect(coordinateTimeoutMock).not.toHaveBeenCalled();
    expect(insertCaseMock).toHaveBeenCalledWith(expect.objectContaining({ actionTaken: "bypass" }));
  });
});
