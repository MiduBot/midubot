import { describe, expect, it } from "bun:test";
import { es } from "@/i18n/es";
import type {
  EvaluationAttempt,
  ModerationCandidate,
} from "@/features/ai-moderation";
import {
  buildReviewCard,
  type ReviewCardInput,
} from "@/features/ai-moderation/services/review-card.service";

const ok = (label: "malicious" | "selfpromo"): EvaluationAttempt => ({
  status: "ok",
  evaluation: {
    outcome: "violation",
    confidence: label === "malicious" ? 0.95 : 0.91,
    targets: [{
      candidateIndex: 0,
      label,
      evidence: [{ quote: "vende @producto", policyTag: "scam" }],
    }],
    reason: "evidencia suficiente @staff",
  },
});

function makeInput(overrides: Partial<ReviewCardInput> = {}): ReviewCardInput {
  const candidate: ModerationCandidate["attachments"] = [
    { url: "https://cdn.test/first.png", name: "first.png", contentType: "image/png" },
    { url: "https://cdn.test/manual.pdf", name: "manual.pdf", contentType: "application/pdf" },
  ];
  return {
    targetId: 41,
    caseRef: "ai-mod:22",
    feature: "ai-mod",
    content: "Vendo @producto " + "x".repeat(3600),
    reportContent: "@staff revisen este mensaje",
    attachments: candidate,
    primary: ok("malicious"),
    judge: ok("malicious"),
    actionLabel: "Timeout 24h",
    pending: true,
    ...overrides,
  };
}

describe("buildReviewCard", () => {
  it("renders neutralized evidence, both evaluations, action, attachment metadata, and review buttons", () => {
    const result = buildReviewCard(makeInput(), es);
    const data = result.embed.toJSON();
    const fields = JSON.stringify(data.fields);
    const components = result.components.flatMap((row) => row.toJSON().components);

    expect(data.description).toContain("@\u200bproducto");
    expect(data.description).toContain("...[truncated]");
    expect(fields).toContain("@\u200bstaff revisen este mensaje");
    expect(fields).toContain("malicious");
    expect(fields).toContain("95%");
    expect(fields).toContain("vende @\u200bproducto");
    expect(fields).toContain("evidencia suficiente @\u200bstaff");
    expect(fields).toContain("Timeout 24h");
    expect(fields).toContain("first.png");
    expect(fields).toContain("manual.pdf");
    expect(data.footer?.text).toContain("ai-mod:22");
    expect(data.image?.url).toBe("https://cdn.test/first.png");
    expect(components.map((component) => component.custom_id)).toEqual([
      "modreview_41_confirm",
      "modreview_41_correct",
    ]);
  });

  it("omits review buttons for an already resolved or non-audit card", () => {
    const result = buildReviewCard(makeInput({ pending: false }), es);

    expect(result.components).toEqual([]);
  });

  it("shows image metadata without adding a second image preview", () => {
    const attachments = Array.from({ length: 3 }, (_, index) => ({
      url: `https://cdn.test/${index}.png`,
      name: `${index}.png`,
      contentType: "image/png",
    }));
    const result = buildReviewCard(makeInput({ attachments }), es);
    const data = result.embed.toJSON();

    expect(data.image?.url).toBe("https://cdn.test/0.png");
    expect(data.fields?.at(-1)?.value).toBe(attachments.map((file, index) =>
      "- (Imagen " + (index + 1) + ") [" + file.name + "](" + file.url + ")"
    ).join("\n"));
  });
});

it("summarizes matching image spam decisions without repeating placeholders or filenames", () => {
  const evaluation = ok("malicious");
  if (evaluation.status !== "ok") throw new Error();
  evaluation.evaluation.targets[0].evidence = [{ quote: "(image)", policyTag: "spam_cross_channel_image" }];
  const { embed } = buildReviewCard(makeInput({
    content: "(image)", reportContent: "<@&123>", primary: evaluation, judge: evaluation,
    enforcement: { authorId: "123", channelId: "456", timeoutUntil: 0 },
  }), es);
  const data = embed.toJSON();
  expect(data.description).toBeUndefined();
  expect(data.fields?.[0].name).toBe(es.aiMod.field_action);
  const text = data.fields?.map(field => field.value).join("\n") ?? "";
  expect(text).toContain(es.aiMod.review_spam_images);
  expect(text.match(/95%/g)).toHaveLength(1);
  expect(text).not.toContain("(image)");
  expect(text).not.toContain("<@&");
  expect(text).toContain("- (Imagen 1) [first.png](https://cdn.test/first.png)\n- [manual.pdf](https://cdn.test/manual.pdf)");
});

it("keeps differing decisions separate", () => {
  const { embed } = buildReviewCard(makeInput({ judge: ok("selfpromo") }), es);
  const names = embed.toJSON().fields?.map(field => field.name);
  expect(names).toContain(es.aiMod.review_classifier);
  expect(names).toContain(es.aiMod.review_judge);
});
