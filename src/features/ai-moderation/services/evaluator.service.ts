import { env } from "@/config/env";
import {
  AIClientService,
  type AIGenerationAttempt,
  type AIGenerationResult,
  type ChatTurn,
} from "@/features/ai-mod/services/ai-client.service";
import type {
  EvaluationAttempt,
  ModerationCandidate,
  ModerationPolicy,
} from "../types";
import { moderationResponseSchema, parseModelEvaluation } from "./output-parser.service";
import { evaluateDecisions } from "./decision.service";

export interface DualEvaluationInput {
  candidates: ModerationCandidate[];
  policy: ModerationPolicy;
  primarySystemPrompt: string;
  judgeSystemPrompt: string;
  userPrompt: string;
  correctionContext?: string;
  images?: Buffer[];
}

export interface DualEvaluationResult {
  primary: EvaluationAttempt;
  judge: EvaluationAttempt;
  primaryGeneration: AIGenerationResult | null;
  judgeGeneration: AIGenerationResult | null;
}

let evaluationQueue: Promise<void> = Promise.resolve();

function parseAttempt(
  attempt: AIGenerationAttempt,
  policy: ModerationPolicy,
  candidates: readonly ModerationCandidate[],
): EvaluationAttempt {
  if (attempt.status !== "ok") {
    return { status: attempt.status, error: attempt.error };
  }
  return parseModelEvaluation(attempt.result.text, policy, candidates);
}

function normalizeSettledAttempt(
  settled: PromiseSettledResult<AIGenerationAttempt>,
): AIGenerationAttempt {
  if (settled.status === "fulfilled") return settled.value;
  return {
    status: "provider_error",
    error: settled.reason instanceof Error ? settled.reason.message : String(settled.reason),
  };
}

async function runEvaluation(input: DualEvaluationInput): Promise<DualEvaluationResult> {
  let fallback = false;
  if (env.AI_MOD_DECISION_MODEL && input.policy.feature === "ai-mod" &&
      !input.images?.length && input.candidates.length &&
      input.candidates.every((candidate) => candidate.content.trim() && candidate.content !== "(image)" && !candidate.attachments.length)) {
    const decision = await evaluateDecisions(input);
    if (decision) return decision;
    fallback = true;
  }
  const messages: ChatTurn[] = [{
    role: "user",
    content: input.images?.length
      ? [{ type: "text", text: input.userPrompt }, ...input.images.map((image) => ({ type: "image" as const, image }))]
      : input.userPrompt,
  }];
  const options = {
    ...(!input.images?.length && env.AI_MODEL === "nvidia/nemotron-3.5-lightning-30b-a3b" &&
      { responseSchema: moderationResponseSchema }),
    model: input.images?.length ? env.AI_MOD_VISION_MODEL : env.AI_MODEL,
    temperature: 0,
    timeoutMs: fallback ? 20_000 : 180_000,
  };
  const [primarySettled, judgeSettled] = await Promise.allSettled([
    AIClientService.chatMessagesAttempt(input.primarySystemPrompt, messages, options),
    AIClientService.chatMessagesAttempt(input.judgeSystemPrompt, messages, options),
  ]);
  const primaryAttempt = normalizeSettledAttempt(primarySettled);
  const judgeAttempt = normalizeSettledAttempt(judgeSettled);

  return {
    primary: parseAttempt(primaryAttempt, input.policy, input.candidates),
    judge: parseAttempt(judgeAttempt, input.policy, input.candidates),
    primaryGeneration: primaryAttempt.status === "ok" ? primaryAttempt.result : null,
    judgeGeneration: judgeAttempt.status === "ok" ? judgeAttempt.result : null,
  };
}

export function evaluateDual(input: DualEvaluationInput): Promise<DualEvaluationResult> {
  const result = evaluationQueue.then(
    () => runEvaluation(input),
    () => runEvaluation(input),
  );
  evaluationQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}
