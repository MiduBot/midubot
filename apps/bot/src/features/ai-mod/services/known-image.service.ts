import type { Message } from "discord.js";
import {
  ModerationConfigService,
  ModerationReviewService,
  ModerationRunsService,
  type AdjudicationResult,
  type DualEvaluationResult,
} from "@/features/ai-moderation";
import { AiModConfigService } from "./ai-mod-config.service";
import { enforceAiModDecision } from "./moderation-enforcement.service";
import { toCandidate } from "./report-evidence.service";

export async function reviewKnownImage(
  message: Message,
  sha256: string,
  match: { name: string; similarity: { confidence: number } },
): Promise<"legacy" | "allowed" | "handled"> {
  const guildId = message.guildId;
  if (!guildId || !await AiModConfigService.isEnabled(guildId) ||
      await ModerationConfigService.getMode(guildId, "ai-mod") !== "autonomous") return "legacy";

  // Exempt only the exact file, never the entire family of similar images.
  const key = `[image:${sha256}]`;
  const previous = await ModerationReviewService.previousDecision(guildId, key);
  if (previous?.expectedLabel === "allow") return "allowed";

  const evaluation: DualEvaluationResult = {
    primary: { status: "skipped" }, judge: { status: "skipped" },
    primaryGeneration: null, judgeGeneration: null,
  };
  const adjudication: AdjudicationResult = {
    kind: "auto_violation",
    reason: `${match.name} (${match.similarity.confidence}%)`,
    targets: [{ candidateIndex: 0, label: "malicious" }],
  };
  const persisted = await ModerationRunsService.create({
    guildId, feature: "ai-mod", mode: "autonomous", triggerMessageId: message.id,
    reporterId: null, reportContent: null, candidates: [toCandidate(message, 0, key)],
    evaluation, adjudication,
  });
  await enforceAiModDecision({
    ...persisted, report: message, messagesByIndex: new Map([[0, message]]),
    evaluations: evaluation, adjudication, imageConfidence: match.similarity.confidence / 100,
  });
  return "handled";
}
