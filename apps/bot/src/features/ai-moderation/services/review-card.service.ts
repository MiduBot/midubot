import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from "discord.js";
import type { Translations } from "@/i18n";
import type {
  EvaluationAttempt,
  ModerationCandidate,
  ModerationFeature,
} from "../types";

export interface ReviewCardInput {
  targetId: number;
  caseRef: string;
  feature: ModerationFeature;
  content: string;
  reportContent: string | null;
  attachments: ModerationCandidate["attachments"];
  imageNumbers?: ReadonlyMap<string, number>;
  primary: EvaluationAttempt;
  judge: EvaluationAttempt;
  actionLabel: string;
  pending: boolean;
  imageMatch?: string;
  enforcement?: { authorId: string; channelId: string; timeoutUntil: number };
}

const MAX_DESCRIPTION = 1_900;
const TRUNCATION_SUFFIX = "...[truncated]";

function neutralizeMentions(value: string): string {
  return value.replaceAll("@", "@\u200b");
}

function truncateContent(value: string): string {
  const safeValue = neutralizeMentions(value || "(no content)");
  if (safeValue.length <= MAX_DESCRIPTION) return safeValue;
  return safeValue.slice(0, MAX_DESCRIPTION - TRUNCATION_SUFFIX.length) + TRUNCATION_SUFFIX;
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function evaluationField(attempt: EvaluationAttempt, t: Translations): string {
  if (attempt.status !== "ok") {
    return neutralizeMentions([attempt.status, attempt.error].filter(Boolean).join(" · "));
  }
  const { outcome, confidence, targets, reason } = attempt.evaluation;
  const verdict = {
    violation: t.aiMod.review_violation,
    allow: t.aiMod.review_allow,
    abstain: t.aiMod.review_abstain,
  }[outcome];
  const summary = verdict + " · " + t.aiMod.field_confidence + " **" + percent(confidence) + "**";
  if (outcome === "violation" && targets.length && targets.every(target =>
    target.label === "malicious" && target.evidence.length &&
    target.evidence.every(item => item.policyTag === "spam_cross_channel_image" && item.quote === "(image)")
  )) {
    return summary + "\n" + t.aiMod.review_spam_images;
  }
  const details = targets.map(target => [
    target.label,
    ...target.evidence.map(item => item.quote === "(image)" ? item.policyTag : "“" + item.quote + "” [" + item.policyTag + "]"),
  ].join(" · "));
  return neutralizeMentions([summary, ...details, reason].filter(Boolean).join("\n"));
}

function attachmentField({ attachments, imageNumbers }: ReviewCardInput, label: string): string {
  let imageIndex = 0;
  let result = "";
  for (const [index, attachment] of attachments.entries()) {
    const name = neutralizeMentions(attachment.name).replace(/[\[\]\\\r\n]/g, "_").slice(0, 80) || String(index + 1);
    const url = attachment.url.replaceAll(")", "%29").replaceAll("(", "%28");
    const link = "[" + name + "](" + url + ")";
    const line = /^https?:\/\//i.test(url) && result.length + link.length < 1000 ? link : name;
    const number = attachment.contentType?.startsWith("image/")
      ? (imageNumbers ? imageNumbers.get(attachment.url) : ++imageIndex)
      : undefined;
    const prefix = number ? "(" + label + " " + number + ") " : "";
    const item = (result ? "\n- " : "- ") + prefix + line;
    if (result.length + item.length > 1010) return result + "\n- +" + (attachments.length - index);
    result += item;
  }
  return result;
}

export function buildReviewCard(
  input: ReviewCardInput,
  t: Translations,
): {
  embed: EmbedBuilder;
  components: ActionRowBuilder<ButtonBuilder>[];
} {
  const firstImage = input.attachments.find((attachment) =>
    attachment.contentType?.startsWith("image/"),
  );
  const fields: { name: string; value: string; inline: boolean }[] = [];
  function add(name: string, value: string, inline = false) {
    fields.push({ name, value: value.slice(0, 1024), inline });
  }
  const enforcement = input.enforcement;
  const expires = enforcement && enforcement.timeoutUntil > Date.now()
    ? " · <t:" + Math.floor(enforcement.timeoutUntil / 1000) + ":R>" : "";
  add(t.aiMod.field_action, neutralizeMentions(input.actionLabel || "—") + expires);
  if (enforcement) {
    add(t.aiMod.field_author, "<@" + enforcement.authorId + ">", true);
    add(t.aiMod.field_channel, "<#" + enforcement.channelId + ">", true);
  }
  if (input.imageMatch) {
    add(t.monitor.matched_image, neutralizeMentions(input.imageMatch));
  } else {
    const primary = evaluationField(input.primary, t);
    const judge = evaluationField(input.judge, t);
    if (primary === judge) {
      add(t.aiMod.review_classifier + " · " + t.aiMod.review_judge, primary);
    } else {
      add(t.aiMod.review_classifier, primary.slice(0, 850));
      add(t.aiMod.review_judge, judge.slice(0, 850));
    }
    const report = input.reportContent?.trim();
    if (report) add(t.aiMod.field_report, /^<@&\d+>$/.test(report)
      ? t.aiMod.review_role_report : neutralizeMentions(report).slice(0, 400));
  }
  if (input.attachments.length) {
    add(t.aiMod.review_attachments + " (" + input.attachments.length + ")", attachmentField(input, t.monitor.image_label));
  }
  const embed = new EmbedBuilder()
    .setColor(input.pending ? 0xffaa00 : 0x5865f2)
    .setTitle(input.imageMatch ? t.monitor.duplicate_title : input.enforcement ? t.aiMod.auto_title : `${input.feature}: ${t.aiMod.review_title}`)
    .addFields(fields)
    .setFooter({ text: neutralizeMentions(input.caseRef) })
    .setTimestamp();

  if (input.content.trim() && !(input.content === "(image)" && firstImage)) {
    embed.setDescription("**" + t.aiMod.field_message + "**\n" + truncateContent(input.content));
  }
  if (firstImage) embed.setImage(firstImage.url);

  if (!input.pending) return { embed, components: [] };

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`modreview_${input.targetId}_confirm`)
      .setLabel(t.aiMod.review_confirm)
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(input.enforcement
        ? `modreview_${input.targetId}_undo_${input.enforcement.timeoutUntil}`
        : `modreview_${input.targetId}_correct`)
      .setLabel(input.enforcement ? t.aiMod.undo : t.aiMod.review_correct)
      .setStyle(ButtonStyle.Danger),
  );

  return { embed, components: [row] };
}
