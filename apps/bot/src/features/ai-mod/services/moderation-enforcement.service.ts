import { imageControls } from "@/features/images/services/image-controls";
import {
  ChannelType,
  type GuildMember,
  type Message,
  type TextChannel,
} from "discord.js";
import { safeDelete, safeTimeout } from "@/core/discord/moderation";
import { logger } from "@/core/logger";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";
import { LogChannelService } from "@/features/log-channel";
import {
  ModerationActionCoordinator,
  ModerationRunsService,
} from "@/features/ai-moderation";
import type {
  AdjudicationResult,
  DualEvaluationResult,
  ModerationCandidate,
  ModerationLabel,
} from "@/features/ai-moderation";
import { alertMentions } from "./alert-mentions.service";
import { CasesService } from "./cases.service";
import { SelfpromoBypassService } from "./selfpromo-bypass.service";
import { classifySelfpromoPlatform } from "./selfpromo-platform.service";
import { prepareEvidenceFiles, type AttachmentPayload } from "@/features/ai-moderation/services/evidence-files.service";
import { buildReviewCard } from "@/features/ai-moderation/services/review-card.service";

const ONE_HOUR_MS = 60 * 60 * 1000;
const ONE_DAY_MS = 24 * ONE_HOUR_MS;

export interface AiModEnforcementInput {
  banRepeatOffender?: boolean;
  imageConfidence?: number;
  report: Message;
  runId: number;
  targetIdsByCandidate: Map<number, number>;
  messagesByIndex: Map<number, Message>;
  adjudication: AdjudicationResult;
  evaluations: DualEvaluationResult;
}

interface ActiveTarget {
  candidateIndex: number;
  targetId: number;
  label: ModerationLabel;
  message: Message;
}

function verdictForLabel(label: ModerationLabel): number {
  return label === "selfpromo" ? 2 : 1;
}

function confidenceForTarget(
  evaluations: DualEvaluationResult,
  candidateIndex: number,
): number {
  const confidences = [evaluations.primary, evaluations.judge]
    .filter((attempt): attempt is Extract<typeof attempt, { status: "ok" }> => attempt.status === "ok")
    .filter((attempt) => attempt.evaluation.targets.some((target) => target.candidateIndex === candidateIndex))
    .map((attempt) => attempt.evaluation.confidence);
  return Math.max(...confidences, 0);
}

function reasonForEvaluation(evaluations: DualEvaluationResult): string {
  for (const attempt of [evaluations.primary, evaluations.judge]) {
    if (attempt.status === "ok") return attempt.evaluation.reason;
  }
  return "";
}

async function findMember(report: Message, target: Message): Promise<GuildMember | null> {
  return (await report.guild?.members.fetch({ user: target.author.id, force: true }).catch(() => null)) ?? null;
}

async function insertCase(
  input: AiModEnforcementInput,
  target: ActiveTarget,
  actionTaken: string,
  resolved: boolean,
  resolvedAction: string | null,
  timeoutUntil = 0,
): Promise<number> {
  return CasesService.insert({
    moderationTargetId: target.targetId,
    guildId: input.report.guild!.id,
    authorId: target.message.author.id,
    channelId: target.message.channelId,
    messageId: target.message.id,
    content: target.message.content || "(image)",
    verdict: verdictForLabel(target.label),
    confidence: input.imageConfidence ?? confidenceForTarget(input.evaluations, target.candidateIndex),
    platform: target.label === "selfpromo" ? 2 : 0,
    reason: reasonForEvaluation(input.evaluations) || input.adjudication.reason,
    actionTaken,
    timeoutUntil: timeoutUntil || null,
    resolved,
    resolvedBy: resolved ? "system" : null,
    resolvedAction,
  });
}

function attachmentsForMessage(message: Message): ModerationCandidate["attachments"] {
  return Array.from(message.attachments.values()).map((attachment) => ({
    url: attachment.url,
    name: attachment.name ?? "attachment",
    contentType: attachment.contentType ?? null,
  }));
}

async function sendRichReviewAlert(input: {
  report: Message;
  target: ActiveTarget;
  evaluations: DualEvaluationResult;
  imageMatch?: string;
  channel: TextChannel;
  deleted: boolean;
  banned: boolean;
  timeoutUntil: number;
  durationMs: number;
  caseId: number;
  files: AttachmentPayload[];
}): Promise<void> {
  const guild = input.report.guild;
  if (!guild) return;
  const mentions = await alertMentions(guild.id);
  try {
    const lang = await LanguageService.getLanguage(guild.id);
    const t = getTranslation(lang);
    const attachments = attachmentsForMessage(input.target.message);
    const controls = imageControls(input.files, t.monitor, input.target.message.author.id);
    const { embed, components } = buildReviewCard(
      {
        targetId: input.target.targetId,
        caseRef: `ai-mod:${input.caseId > 0 ? input.caseId : `target-${input.target.targetId}`}`,
        feature: "ai-mod",
        content: input.target.message.content || "(image)",
        reportContent: input.report.id === input.target.message.id ? null : input.report.content || null,
        attachments,
        imageNumbers: new Map(input.files.map((file, index) => [file.sourceUrl ?? "", index + 1])),
        primary: input.evaluations.primary,
        judge: input.evaluations.judge,
        actionLabel: [
          input.deleted ? t.aiMod.auto_deleted : t.aiMod.auto_kept,
          input.banned ? t.aiMod.auto_ban : input.timeoutUntil ? `${t.aiMod.auto_timeout} (${input.durationMs / ONE_HOUR_MS} h)` : t.aiMod.auto_no_timeout,
        ].join(" · "),
        imageMatch: input.imageMatch,
        enforcement: {
          authorId: input.target.message.author.id,
          channelId: input.target.message.channelId,
          timeoutUntil: input.timeoutUntil,
        },
        pending: true,
      },
      t,
    );
    const payload = {
      ...mentions,
      embeds: [embed],
      components,
    };
    try {
      await input.channel.send({ ...payload, files: controls.files, components: [...components, ...controls.rows] });
    } catch (error) {
      if (!input.files.length) throw error;
      await input.channel.send(payload);
    }
  } catch (error) {
    logger.warn(`ai-mod: failed to send rich review card: ${error}`);
    const { message, targetId } = input.target;
    const actions = [input.deleted && "delete", input.banned && "ban", input.timeoutUntil && "timeout"]
      .filter(Boolean).join(" + ") || "none";
    await input.channel.send({
      allowedMentions: mentions.allowedMentions,
      content: [
        mentions.content,
        `ai-mod #${targetId} · ${actions} · ${message.author.id} · <#${message.channelId}>`,
        message.content.slice(0, 1200).replaceAll("@", "@\u200b"),
      ].filter(Boolean).join("\n"),
      flags: ["SuppressEmbeds"],
    }).catch((failure) => logger.error(`ai-mod: log delivery failed for target ${targetId}`, failure));
  }
}

async function deleteAndVerify(message: Message): Promise<boolean> {
  if (!await safeDelete(message)) return false;
  if (!message.attachments.size) return true;
  try {
    await message.fetch(true);
    logger.warn(`ai-mod: message ${message.id} still visible after deletion`);
  } catch (error) {
    // Unknown Message is the only response that confirms absence.
    if (error && typeof error === "object" && "code" in error && error.code === 10008) return true;
    logger.warn(`ai-mod: cannot verify deletion of ${message.id}: ${error}`);
  }
  return false;
}

export async function enforceAiModDecision(input: AiModEnforcementInput): Promise<void> {
  if (input.adjudication.kind !== "auto_violation" && input.adjudication.kind !== "temporary_action") {
    return;
  }

  const guild = input.report.guild;
  if (!guild) return;
  const logChannelId = await LogChannelService.getLogChannel(guild.id);
  if (!logChannelId) return;
  const channel = await guild.channels.fetch(logChannelId).catch(() => null);
  if (!channel || channel.type !== ChannelType.GuildText) return;
  if (guild.members.me && !channel.permissionsFor(guild.members.me)?.has(["ViewChannel", "SendMessages", "EmbedLinks"])) return;

  const defaultDuration = input.adjudication.kind === "temporary_action" ? ONE_HOUR_MS : ONE_DAY_MS;
  const activeTargets: ActiveTarget[] = [];
  for (const adjudicatedTarget of input.adjudication.targets) {
    const message = input.messagesByIndex.get(adjudicatedTarget.candidateIndex);
    const targetId = input.targetIdsByCandidate.get(adjudicatedTarget.candidateIndex);
    if (!message || message.author.bot || message.member?.permissions.has("ManageMessages") || targetId === undefined) continue;

    const activeTarget = {
      candidateIndex: adjudicatedTarget.candidateIndex,
      targetId,
      label: adjudicatedTarget.label,
      message,
    };
    if (
      adjudicatedTarget.label === "selfpromo" &&
      classifySelfpromoPlatform(message.content) !== "other" &&
      await SelfpromoBypassService.isBypass(input.report.guild!.id, message.channelId)
    ) {
      await ModerationRunsService.setTargetAction(targetId, "bypass", "succeeded");
      await insertCase(input, activeTarget, "bypass", true, "bypass");
      continue;
    }
    activeTargets.push(activeTarget);
  }

  const evidenceFiles = new Map<number, AttachmentPayload[]>();
  await Promise.all(activeTargets.map(async (target) => {
    try {
      evidenceFiles.set(
        target.targetId,
        await prepareEvidenceFiles(attachmentsForMessage(target.message), fetch, 10),
      );
    } catch (error) {
      logger.warn(`ai-mod: failed to prepare evidence files: ${error}`);
      evidenceFiles.set(target.targetId, []);
    }
  }));

  const bannedTargets = new Set<number>();
  const timeoutResults = new Map<number, number>();
  const highConfidenceAuthors = new Set<string>();
  const timeoutTargets = new Map<string, ActiveTarget>();
  for (const target of activeTargets) {
    const confirmed = [input.evaluations.primary, input.evaluations.judge].every(attempt =>
      attempt.status === "ok" && attempt.evaluation.outcome === "violation" &&
      attempt.evaluation.confidence >= 0.95 && attempt.evaluation.targets.some(item =>
        item.candidateIndex === target.candidateIndex && item.label === target.label
      )
    );
    if (confirmed) highConfidenceAuthors.add(target.message.author.id);
    timeoutTargets.set(target.message.author.id, timeoutTargets.get(target.message.author.id) ?? target);
  }
  await Promise.all(
    [...timeoutTargets].map(async ([authorId, target]) => {
      const member = await findMember(input.report, target.message);
      if (!member) return;
      const confirmed = highConfidenceAuthors.has(authorId);
      const durationMs = confirmed ? ONE_DAY_MS : defaultDuration;
      const active = member.isCommunicationDisabled();
      if (active && (!confirmed || !member.communicationDisabledUntilTimestamp ||
          member.communicationDisabledUntilTimestamp >= Date.now() + durationMs)) return;
      if (!active && input.banRepeatOffender && member.bannable && target.label === "malicious" &&
          input.adjudication.kind === "auto_violation") {
        const ban = await ModerationActionCoordinator.ban({
          runId: input.runId, targetId: target.targetId, guildId: guild.id, messageId: target.message.id,
        }, async () => {
          await member.ban({ reason: `ai-mod:${guild.id}:${target.targetId}` });
          return true;
        });
        if (!ban.executed) return;
        if (ban.status === "succeeded") {
          bannedTargets.add(target.targetId);
          return;
        }
      }
      let until = 0;
      const result = await ModerationActionCoordinator.timeout(
        {
          runId: input.runId,
          targetId: target.targetId,
          guildId: input.report.guild!.id,
          authorId,
          durationMs,
        },
        () => safeTimeout(member, durationMs, `ai-mod: ${input.adjudication.reason}`, (value) => { until = value; }),
      );
      if (result.executed && result.status === "succeeded") timeoutResults.set(target.targetId, until);
    }),
  );

  await Promise.all(
    activeTargets.map(async (target) => {
      const deletion = await ModerationActionCoordinator.delete(
        {
          runId: input.runId,
          targetId: target.targetId,
          guildId: input.report.guild!.id,
          messageId: target.message.id,
        },
        () => deleteAndVerify(target.message),
      );
      const deleted = deletion.executed && deletion.status === "succeeded";
      const timeoutUntil = timeoutResults.get(target.targetId) ?? 0;
      const banned = bannedTargets.has(target.targetId);
      if (!deletion.executed && !timeoutUntil && !banned) return;
      const actionTaken = [deleted && "delete", timeoutUntil && "timeout", banned && "ban"].filter(Boolean).join("+") || "none";
      const resolved = deleted && input.adjudication.kind === "auto_violation";
      let caseId = 0;
      try {
        await ModerationRunsService.setTargetAction(target.targetId, actionTaken, resolved ? "succeeded" : "pending");
        caseId = await insertCase(input, target, actionTaken, resolved, resolved ? "auto" : null, timeoutUntil);
      } catch (error) {
        logger.error("ai-mod: failed to record action", error);
      }
      await sendRichReviewAlert({
        report: input.report,
        channel,
        imageMatch: input.imageConfidence !== undefined ? input.adjudication.reason : undefined,
        target,
        evaluations: input.evaluations,
        deleted,
        banned,
        timeoutUntil,
        durationMs: highConfidenceAuthors.has(target.message.author.id) ? ONE_DAY_MS : defaultDuration,
        caseId,
        files: evidenceFiles.get(target.targetId) ?? [],
      });
    }),
  );
}
