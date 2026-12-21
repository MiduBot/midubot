import { afterEach, describe, expect, it, mock, spyOn } from "bun:test";
import { AI_MOD_POLICY } from "@/features/ai-mod/services/moderation-policy.service";
import { adjudicate } from "@/features/ai-moderation/services/adjudicator.service";

const model = "nvidia/nemotron-3.5-decision-8b";
mock.module("@/config/env", () => ({
  env: {
    AI_API_URL: "https://integrate.api.nvidia.com/v1/chat/completions",
    AI_API_KEY: "test",
    AI_MOD_DECISION_MODEL: model,
  },
}));
const generate = mock(async () => ({ status: "timeout" }));
mock.module("@/features/ai-mod/services/ai-client.service", () => ({
  AIClientService: { chatMessagesAttempt: generate },
}));
import { evaluateDual } from "@/features/ai-moderation/services/evaluator.service";
import { pingDecision } from "@/features/ai-moderation/services/decision.service";
import { env } from "@/config/env";

const input = {
  policy: AI_MOD_POLICY,
  candidates: [{ index: 0, content: "claim your prize", attachments: [], authorId: "a", messageId: "m", channelId: "c" }],
  primarySystemPrompt: "primary",
  judgeSystemPrompt: "judge",
  userPrompt: '<mensaje index="0">claim your prize</mensaje>',
};

function answer(noul: number) {
  return { type: "noul", noul };
}

function response(flag: number, clear: number) {
  return Response.json({
    model,
    answers: {
      flag_0_malicious: answer(flag), clear_0_malicious: answer(clear),
      flag_0_selfpromo: answer(0.01), clear_0_selfpromo: answer(0.99),
    },
    usage: { input_tokens: 123, output_tokens: 4 },
  });
}

afterEach(() => {
  env.AI_MOD_DECISION_FALLBACK = false;
  mock.restore();
  generate.mockClear();
});

describe("NVIDIA Decision", () => {
  it("uses the bounded dual fallback on timeout, skips the outage and recovers after a ping", async () => {
    env.AI_MOD_DECISION_FALLBACK = true;
    const request = spyOn(globalThis, "fetch")
      .mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"))
      .mockResolvedValueOnce(response(0.01, 0.99))
      .mockResolvedValueOnce(response(0.01, 0.99));
    const result = await evaluateDual(input);
    expect(adjudicate({ ...result, policy: AI_MOD_POLICY }).kind).toBe("technical_error");
    expect(generate).toHaveBeenCalledTimes(2);
    expect(generate).toHaveBeenCalledWith("primary", expect.any(Array), expect.objectContaining({ timeoutMs: 20_000 }));
    await evaluateDual(input);
    expect(request).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledTimes(4);
    await pingDecision();
    const recovered = await evaluateDual(input);
    expect(adjudicate({ ...recovered, policy: AI_MOD_POLICY }).kind).toBe("auto_allow");
    expect(generate).toHaveBeenCalledTimes(4);
  });

  it("uses the fallback for NVIDIA DEGRADED and retries Decision after one minute", async () => {
    env.AI_MOD_DECISION_FALLBACK = true;
    const now = Date.now();
    const clock = spyOn(Date, "now").mockReturnValue(now);
    const request = spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("DEGRADED", { status: 400 }))
      .mockResolvedValueOnce(response(0.01, 0.99));
    await evaluateDual(input);
    expect(generate).toHaveBeenCalledTimes(2);
    clock.mockReturnValue(now + 60_001);
    await evaluateDual(input);
    expect(request).toHaveBeenCalledTimes(2);
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("does not bypass validation or authentication errors with a fallback", async () => {
    env.AI_MOD_DECISION_FALLBACK = true;
    spyOn(globalThis, "fetch").mockResolvedValueOnce(response(1.2, 0.02))
      .mockResolvedValueOnce(new Response("unauthorized", { status: 401 }));
    await evaluateDual(input);
    await evaluateDual(input);
    expect(generate).not.toHaveBeenCalled();
  });

  it("uses one structured request, preserves evidence and counts usage once", async () => {
    const request = spyOn(globalThis, "fetch").mockResolvedValue(response(0.98, 0.01));
    const result = await evaluateDual(input);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0]).toBe("https://integrate.api.nvidia.com/v1/systemone");
    const body = JSON.parse(String(request.mock.calls[0][1]?.body));
    expect(body.model).toBe(model);
    expect(body.messages).toBeUndefined();
    expect(body.state).toContain("claim your prize");
    expect(Object.keys(body.questions)).toHaveLength(4);
    expect(generate).not.toHaveBeenCalled();
    expect(result.primaryGeneration?.inputTokens).toBe(123);
    expect(result.judgeGeneration?.inputTokens).toBeNull();
    expect(result.primary).toMatchObject({ evaluation: { targets: [
      { candidateIndex: 0, label: "malicious", evidence: [{ quote: "claim your prize", policyTag: "malicious" }] },
    ] } });
    expect(adjudicate({ ...result, policy: AI_MOD_POLICY }).kind).toBe("auto_violation");
  });

  it("allows clean messages and avoids automatic violations on disagreement", async () => {
    spyOn(globalThis, "fetch").mockResolvedValueOnce(response(0.01, 0.99))
      .mockResolvedValueOnce(response(0.99, 0.99));
    expect(adjudicate({ ...await evaluateDual(input), policy: AI_MOD_POLICY }).kind).toBe("auto_allow");
    expect(adjudicate({ ...await evaluateDual(input), policy: AI_MOD_POLICY }).kind).not.toBe("auto_violation");
  });

  it("never sanctions on incomplete, invalid or degraded responses", async () => {
    spyOn(globalThis, "fetch").mockResolvedValueOnce(response(1.1, 0.01))
      .mockResolvedValueOnce(Response.json({ model, answers: {}, usage: { input_tokens: 1, output_tokens: 0 } }))
      .mockResolvedValueOnce(new Response("DEGRADED", { status: 400 }));
    for (let i = 0; i < 3; i++) {
      expect(adjudicate({ ...await evaluateDual(input), policy: AI_MOD_POLICY }).kind).toBe("technical_error");
    }
    expect(generate).not.toHaveBeenCalled();
  });

  it("checks availability through systemone and leaves image scans on vision", async () => {
    const request = spyOn(globalThis, "fetch").mockResolvedValue(response(0.01, 0.99));
    expect(await pingDecision()).toBeGreaterThanOrEqual(0);
    await evaluateDual({ ...input, images: [Buffer.from("img")] });
    expect(request).toHaveBeenCalledTimes(1);
    expect(generate).toHaveBeenCalledTimes(2);
  });
});
