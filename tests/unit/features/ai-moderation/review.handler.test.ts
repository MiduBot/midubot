import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { ButtonInteraction, ModalSubmitInteraction } from "discord.js";
import { ActionRow, ButtonStyle, ComponentType } from "discord.js";

import type { WithReplyMock } from "../../../mocks/discord";

const reviewMock = {
  confirm: mock(async () => true),
  correct: mock(async () => true),
};
const runsMock = {
  setTargetAction: mock(async () => {}),
  getTarget: mock(async () => ({
    id: 41,
    runId: 9,
    guildId: "g1",
    candidateIndex: 0,
    messageId: "m1",
    authorId: "offender",
    channelId: "c1",
    content: "mensaje",
    attachments: [],
    finalLabel: "malicious",
    action: "timeout",
    actionStatus: "pending",
    audited: false,
    expiresAt: new Date(),
    createdAt: new Date(),
  })),
  getRun: mock(async () => ({
    id: 9,
    guildId: "g1",
    feature: "ai-mod",
    mode: "autonomous",
    triggerMessageId: "report",
    reporterId: "reporter",
    reportContent: "revisar",
    primary: { status: "ok", evaluation: {
      outcome: "violation",
      confidence: 0.95,
      targets: [{ candidateIndex: 0, label: "malicious", evidence: [] }],
      reason: "scam",
    } },
    judge: { status: "ok", evaluation: {
      outcome: "violation",
      confidence: 0.92,
      targets: [{ candidateIndex: 0, label: "malicious", evidence: [] }],
      reason: "scam",
    } },
    finalKind: "temporary_action",
    decisionReason: "agreement",
    createdAt: new Date(),
  })),
};
const rolesMock = { list: mock(async () => []) };
const notifyMock = { list: mock(async () => []) };
const timeoutMock = mock(async () => {});

mock.module("@/features/language", () => ({
  LanguageService: { getLanguage: mock(async () => "es") },
}));
mock.module("@/features/ai-moderation/services/review.service", () => ({
  ModerationReviewService: reviewMock,
}));
mock.module("@/features/ai-moderation/services/runs.service", () => ({
  ModerationRunsService: runsMock,
}));
mock.module("@/features/ai-mod/services/mod-role.service", () => ({
  ModRoleService: rolesMock,
}));
mock.module("@/features/ai-mod/services/notify-targets.service", () => ({
  NotifyTargetsService: notifyMock,
}));

import {
  handleModerationReviewButton,
} from "@/features/ai-moderation/handlers/review-button.handler";
import {
  handleModerationReviewModal,
} from "@/features/ai-moderation/handlers/review-modal.handler";

function makeButton(
  customId: string,
  options: { manageMessages?: boolean; roles?: string[] } = {},
): WithReplyMock<ButtonInteraction> {
  const roles = new Set(options.roles ?? []);
  const replyMock = mock(async () => {});
  return {
    replyMock,
    customId,
    guildId: "g1",
    user: { id: "reviewer", username: "reviewer" },
    member: {
      permissions: { has: () => options.manageMessages ?? false },
      roles: { cache: { has: (roleId: string) => roles.has(roleId) } },
    },
    message: { embeds: [], components: [], edit: mock(async () => {}) },
    reply: replyMock,
    editReply: mock(async () => {}),
    showModal: mock(async () => {}),
    replied: false,
    deferred: false,
  } as unknown as WithReplyMock<ButtonInteraction>;
}

function makeModal(expectedLabel: string, reason = "motivo humano"): WithReplyMock<ModalSubmitInteraction> {
  const replyMock = mock(async () => {});
  return {
    replyMock,
    customId: "modreview_correct:41",
    guildId: "g1",
    user: { id: "reviewer", username: "reviewer" },
    member: {
      permissions: { has: () => true },
      roles: { cache: { has: () => false } },
    },
    fields: {
      getTextInputValue: (id: string) => id === "expected_label" ? expectedLabel : reason,
    },
    guild: {
      members: {
        fetch: mock(async () => ({
          isCommunicationDisabled: () => true,
          timeout: timeoutMock,
        })),
      },
    },
    message: { embeds: [], components: [], edit: mock(async () => {}) },
    reply: replyMock,
    editReply: mock(async () => {}),
    replied: false,
    deferred: false,
  } as unknown as WithReplyMock<ModalSubmitInteraction>;
}

beforeEach(() => {
  reviewMock.confirm.mockReset();
  reviewMock.confirm.mockImplementation(async () => true);
  reviewMock.correct.mockReset();
  reviewMock.correct.mockImplementation(async () => true);
  runsMock.getTarget.mockClear();
  runsMock.getRun.mockClear();
  rolesMock.list.mockClear();
  notifyMock.list.mockClear();
  timeoutMock.mockClear();
});

describe("moderation review handlers", () => {
  function undoButton(until: number, current = until, banReason = "") {
    const button = makeButton(`modreview_41_undo_${until}`, { manageMessages: true });
    const remove = mock(async () => {});
    Object.assign(button, {
      memberPermissions: { has: () => true },
      deferReply: mock(async () => {}),
      guild: {
        id: "g1",
        members: { fetch: mock(async () => ({
          communicationDisabledUntilTimestamp: current,
          isCommunicationDisabled: () => true,
          timeout: timeoutMock,
        })) },
        bans: { fetch: mock(async () => ({ reason: banReason })), remove },
      },
    });
    return { button, remove };
  }

  it("undo saves allow once and removes only the original timeout", async () => {
    const { button } = undoButton(Date.now() + 60000);
    await handleModerationReviewButton(button);
    expect(reviewMock.correct).toHaveBeenCalledWith(expect.objectContaining({
      expectedLabel: "allow", targetId: 41, reviewerId: "reviewer", guildId: "g1",
    }));
    expect(timeoutMock).toHaveBeenCalledTimes(1);
    reviewMock.correct.mockResolvedValueOnce(false);
    await handleModerationReviewButton(button);
    expect(timeoutMock).toHaveBeenCalledTimes(1);
  });

  it("leaves a replacement timeout in place", async () => {
    const { button } = undoButton(Date.now() + 60000, Date.now() + 90000);
    await handleModerationReviewButton(button);
    expect(timeoutMock).not.toHaveBeenCalled();
    expect(runsMock.setTargetAction).toHaveBeenCalledWith(41, "timeout", "undo_partial");
  });

  it("revokes only the selected check action and keeps the copyable block", async () => {
    const { button } = undoButton(Date.now() + 60_000);
    const customId = button.customId + "_check";
    Object.assign(button, { customId });
    const row = new ActionRow({
      type: ComponentType.ActionRow,
      components: [customId, "modreview_42_undo_0_check"].map((id) => ({
        type: ComponentType.Button, custom_id: id, label: id, style: ButtonStyle.Danger,
      })),
    });
    Object.assign(button.message, { components: [row] });
    await handleModerationReviewButton(button);
    expect(timeoutMock).toHaveBeenCalledTimes(1);
    const patch = (button.message.edit as ReturnType<typeof mock>).mock.calls[0][0];
    expect(patch.content).toBeUndefined();
    const buttons = patch.components[0].toJSON().components;
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[1].disabled).toBeFalsy();
  });

  it("requires sanction permissions before writing feedback", async () => {
    const { button } = undoButton(Date.now() + 60000);
    Object.assign(button, { memberPermissions: { has: () => false } });
    await handleModerationReviewButton(button);
    expect(reviewMock.correct).not.toHaveBeenCalled();
    expect(timeoutMock).not.toHaveBeenCalled();
  });

  it("unbans only when the current reason matches this automatic case", async () => {
    const target = await runsMock.getTarget();
    for (const reason of ["manual", "ai-mod:g1:41"]) {
      runsMock.getTarget.mockResolvedValueOnce({ ...target, action: "delete+ban" });
      const { button, remove } = undoButton(0, 0, reason);
      await handleModerationReviewButton(button);
      expect(remove).toHaveBeenCalledTimes(reason === "manual" ? 0 : 1);
    }
  });

  it("rejects unauthorized reviewers", async () => {
    const interaction = makeButton("modreview_41_confirm");

    await handleModerationReviewButton(interaction);

    expect(interaction.replyMock).toHaveBeenCalled();
    expect(reviewMock.confirm).not.toHaveBeenCalled();
  });

  it("confirms without calling AI and disables review components", async () => {
    const interaction = makeButton("modreview_41_confirm", { manageMessages: true });

    await handleModerationReviewButton(interaction);

    expect(reviewMock.confirm).toHaveBeenCalledWith(41, "g1", "ai-mod", "reviewer");
    expect(interaction.message.edit).toHaveBeenCalledWith({ components: [] });
  });

  it("allows a configured mod role to review", async () => {
    rolesMock.list.mockImplementation(async () => [{ id: 1, guildId: "g1", roleId: "mod-role" }]);
    const interaction = makeButton("modreview_41_confirm", { roles: ["mod-role"] });

    await handleModerationReviewButton(interaction);

    expect(reviewMock.confirm).toHaveBeenCalled();
  });

  it("allows configured notify users and roles to review", async () => {
    notifyMock.list.mockImplementation(async () => [
      { id: 1, guildId: "g1", targetId: "reviewer", targetType: "user" },
    ]);
    const userInteraction = makeButton("modreview_41_confirm");
    await handleModerationReviewButton(userInteraction);
    expect(reviewMock.confirm).toHaveBeenCalled();

    reviewMock.confirm.mockClear();
    notifyMock.list.mockImplementation(async () => [
      { id: 2, guildId: "g1", targetId: "staff-role", targetType: "role" },
    ]);
    const roleInteraction = makeButton("modreview_41_confirm", { roles: ["staff-role"] });
    await handleModerationReviewButton(roleInteraction);
    expect(reviewMock.confirm).toHaveBeenCalled();
  });

  it("keeps card components when another reviewer already resolved target", async () => {
    reviewMock.confirm.mockImplementation(async () => false);
    const interaction = makeButton("modreview_41_confirm", { manageMessages: true });

    await handleModerationReviewButton(interaction);

    expect(interaction.message.edit).not.toHaveBeenCalled();
    expect(interaction.replyMock).toHaveBeenCalled();
  });

  it("opens correction modal with target-specific custom id", async () => {
    const interaction = makeButton("modreview_41_correct", { manageMessages: true });

    await handleModerationReviewButton(interaction);

    expect(interaction.showModal).toHaveBeenCalled();
    const modal = (interaction.showModal as unknown as { mock: { calls: unknown[][] } }).mock.calls[0]?.[0] as {
      toJSON(): { custom_id: string; components: { component: { custom_id: string } }[] };
    };
    const data = modal.toJSON();
    expect(data.custom_id).toBe("modreview_correct:41");
    expect(data.components.map(label => label.component.custom_id)).toEqual(["expected_label", "reason"]);
  });

  it("saves modal feedback without lifting an unrelated timeout", async () => {
    const interaction = makeModal("allow");

    await handleModerationReviewModal(interaction);

    expect(reviewMock.correct).toHaveBeenCalledWith({
      targetId: 41,
      guildId: "g1",
      feature: "ai-mod",
      expectedLabel: "allow",
      reason: "motivo humano",
      reviewerId: "reviewer",
    });
    expect(timeoutMock).not.toHaveBeenCalled();
    expect(interaction.message.edit).toHaveBeenCalledWith({ components: [] });
  });

  it("rejects labels not allowed by feature", async () => {
    const interaction = makeModal("job_offer");

    await handleModerationReviewModal(interaction);

    expect(reviewMock.correct).not.toHaveBeenCalled();
    expect(interaction.replyMock).toHaveBeenCalled();
  });
});
