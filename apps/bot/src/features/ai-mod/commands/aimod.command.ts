import { Message, PermissionFlagsBits } from "discord.js";
import { ModerationConfigService } from "@/features/ai-moderation/services/config.service";
import { ModerationReviewService } from "@/features/ai-moderation/services/review.service";
import { ModerationRunsService } from "@/features/ai-moderation/services/runs.service";
import { canReviewModeration } from "@/features/ai-moderation/services/review-permissions.service";
import { undoModerationSanction } from "@/features/ai-moderation/services/sanction-undo.service";
import { AiModConfigService } from "../services/ai-mod-config.service";
import {
  CasesService,
  type CaseFilter,
  type CaseRow,
} from "../services/cases.service";
import { LanguageService } from "@/features/language";
import { getTranslation } from "@/i18n";
import { isSuperdev } from "@/config/env";
import { logger } from "@/core/logger";
import { hasModeratorRole } from "@/core/discord/permissions";
import { buildActionCheck } from "../services/check.service";

const PAGE_SIZE = 10;

function verdictLabel(
  verdict: number,
  t: ReturnType<typeof getTranslation>,
): string {
  if (verdict === 1) return t.aiMod.case_verdict_malicious;
  if (verdict === 2) return t.aiMod.case_verdict_selfpromo;
  return t.aiMod.case_verdict_unknown;
}

function statusLabel(
  row: CaseRow,
  t: ReturnType<typeof getTranslation>,
): string {
  if (row.resolved) return t.aiMod.case_status_resolved;
  if (row.promptPending) return t.aiMod.case_status_prompt_pending;
  return t.aiMod.case_status_pending;
}

function snippet(content: string, max = 40): string {
  const oneLine = content.replace(/\s+/g, " ").trim();
  if (oneLine.length <= max) return oneLine;
  return `${oneLine.slice(0, max - 1)}…`;
}

function parseFilter(raw: string | undefined): CaseFilter | null {
  if (!raw) return "pending";
  const v = raw.toLowerCase();
  if (v === "pending" || v === "resolved" || v === "all") return v;
  return null;
}

export async function handleAimodCommand(
  message: Message,
  args: string[],
  prefix: string,
): Promise<void> {
  const guildId = message.guild?.id;
  if (!guildId) return;

  const lang = await LanguageService.getLanguage(guildId);
  const t = getTranslation(lang);
  const usage = t.aiMod.usage_aimod.replace("{prefix}", prefix);

  const sub = args[0]?.toLowerCase();
  const permissions = message.member?.permissions;
  const admin = isSuperdev(message.author.id) || permissions?.has(PermissionFlagsBits.ManageGuild);
  if (!admin) {
    const canCheck = sub === "check" &&
      (permissions?.has(PermissionFlagsBits.ManageMessages) || await hasModeratorRole(message));
    const canCorrect = sub === "correct" && await canReviewModeration(message);
    if (!canCheck && !canCorrect) {
      await message.reply(t.aiMod.no_permission);
      return;
    }
  }

  if (args.length < 1) {
    await message.reply(usage);
    return;
  }

  try {
    if (sub === "on") {
      await AiModConfigService.setEnabled(guildId, true);
      await message.reply(t.aiMod.enabled_on);
    } else if (sub === "off") {
      await AiModConfigService.setEnabled(guildId, false);
      await message.reply(t.aiMod.enabled_off);
    } else if (sub === "mode") {
      const requested = args[1]?.toLowerCase();
      const mode = requested === "off" ? "assisted" : requested;
      if (mode !== "autonomous" && mode !== "assisted" && mode !== "shadow") {
        await message.reply(usage);
        return;
      }
      await ModerationConfigService.setMode(guildId, "ai-mod", mode);
      await message.reply(t.aiMod.mode.replace("{mode}", mode));
    } else if (sub === "check") {
      const [actions, enabled, mode] = await Promise.all([
        CasesService.recentActions(guildId),
        AiModConfigService.isEnabled(guildId),
        ModerationConfigService.getMode(guildId, "ai-mod"),
      ]);
      const usernames = new Map<string, string>();
      await Promise.all([...new Set(actions.map(row => row.authorId))].map(async id => {
        const user = await message.client.users.fetch(id).catch(() => null);
        if (user) usernames.set(id, user.username);
      }));
      await message.reply(buildActionCheck(actions, t, usernames, enabled && mode === "autonomous"));
    } else if (sub === "cases") {
      await handleCasesList(message, guildId, args.slice(1), t, usage);
    } else if (sub === "case") {
      await handleCaseDetail(message, guildId, args.slice(1), t, usage);
    } else if (sub === "correct") {
      await handleCorrectDecision(message, guildId, args.slice(1), t, usage);
    } else {
      await message.reply(usage);
    }
  } catch (error) {
    logger.error("aimod command error", error);
    await message.reply(t.commands.error);
  }
}

async function handleCasesList(
  message: Message,
  guildId: string,
  args: string[],
  t: ReturnType<typeof getTranslation>,
  usage: string,
): Promise<void> {
  let filterArg: string | undefined;
  let pageArg: string | undefined;

  if (args[0] && /^\d+$/.test(args[0])) {
    pageArg = args[0];
  } else {
    filterArg = args[0];
    pageArg = args[1];
  }

  const filter = parseFilter(filterArg);
  if (!filter) {
    await message.reply(usage);
    return;
  }

  const page = Math.max(1, Number(pageArg ?? "1") || 1);
  const offset = (page - 1) * PAGE_SIZE;
  const [total, rows] = await Promise.all([
    CasesService.count(guildId, filter),
    CasesService.list(guildId, filter, PAGE_SIZE, offset),
  ]);

  if (total === 0 || rows.length === 0) {
    await message.reply(t.aiMod.cases_empty.replace("{filter}", filter));
    return;
  }

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const header = t.aiMod.cases_header
    .replace("{filter}", filter)
    .replace("{page}", String(page))
    .replace("{pages}", String(pages))
    .replace("{total}", String(total));

  const lines = rows.map((row) =>
    t.aiMod.cases_row
      .replace("{id}", String(row.id))
      .replace("{verdict}", verdictLabel(row.verdict, t))
      .replace("{confidence}", row.confidence.toFixed(2))
      .replace("{status}", statusLabel(row, t))
      .replace("{snippet}", snippet(row.content)),
  );

  await message.reply(`${header}\n${lines.join("\n")}`);
}

async function handleCaseDetail(
  message: Message,
  guildId: string,
  args: string[],
  t: ReturnType<typeof getTranslation>,
  usage: string,
): Promise<void> {
  if (args.length < 1 || Number.isNaN(Number(args[0]))) {
    await message.reply(usage);
    return;
  }

  const id = Number(args[0]);
  const row = await CasesService.get(id);
  if (!row || row.guildId !== guildId) {
    await message.reply(t.aiMod.case_not_found.replace("{id}", String(id)));
    return;
  }

  const messageLink = `https://discord.com/channels/${row.guildId}/${row.channelId}/${row.messageId}`;
  const createdAt =
    row.createdAt instanceof Date && !Number.isNaN(row.createdAt.getTime())
      ? row.createdAt.toISOString()
      : row.createdAt && !(row.createdAt instanceof Date)
        ? String(row.createdAt)
        : t.aiMod.case_none;

  const detail = t.aiMod.case_detail
    .replace("{id}", String(row.id))
    .replace("{authorId}", row.authorId)
    .replace("{channelId}", row.channelId)
    .replace("{messageLink}", messageLink)
    .replace("{verdict}", verdictLabel(row.verdict, t))
    .replace("{confidence}", row.confidence.toFixed(2))
    .replace("{platform}", String(row.platform))
    .replace("{reason}", row.reason || t.aiMod.case_none)
    .replace("{actionTaken}", row.actionTaken || t.aiMod.case_none)
    .replace("{status}", statusLabel(row, t))
    .replace("{feedbackAction}", row.feedbackAction || t.aiMod.case_none)
    .replace("{promptPending}", row.promptPending ? "yes" : "no")
    .replace("{promptError}", row.promptError || t.aiMod.case_none)
    .replace("{createdAt}", createdAt);

  await message.reply(detail);
}

const AI_MOD_EXPECTED_LABELS = new Set(["allow", "malicious", "selfpromo"]);

async function handleCorrectDecision(
  message: Message,
  guildId: string,
  args: string[],
  t: ReturnType<typeof getTranslation>,
  usage: string,
): Promise<void> {
  const rawCaseId = args[0];
  const rawLabel = args[1]?.toLowerCase();
  if (!rawCaseId || !/^\d+$/.test(rawCaseId) || !rawLabel) {
    await message.reply(usage);
    return;
  }
  if (!AI_MOD_EXPECTED_LABELS.has(rawLabel)) {
    await message.reply(t.aiMod.review_invalid_label);
    return;
  }

  const caseId = Number(rawCaseId);
  const row = await CasesService.get(caseId);
  if (!row || row.guildId !== guildId) {
    await message.reply(t.aiMod.case_not_found.replace("{id}", String(caseId)));
    return;
  }
  const targetId = row.moderationTargetId;
  if (!targetId) {
    await message.reply(t.aiMod.case_decision_unsupported);
    return;
  }

  const target = await ModerationRunsService.getTarget(targetId);
  if (!target || target.guildId !== guildId) {
    await message.reply(t.aiMod.review_target_missing);
    return;
  }

  const timeoutUntil = row.timeoutUntil ?? 0;
  const actions = target.action.split("+");
  const banned = actions.includes("ban");
  const hasTimeout = actions.includes("timeout") && timeoutUntil > 0;
  const activeStatus = target.actionStatus !== "undone" && target.actionStatus !== "undo_partial";
  const expectedLabel = rawLabel as "allow" | "malicious" | "selfpromo";
  const shouldUndo = expectedLabel === "allow" && activeStatus && (banned || hasTimeout);
  if (shouldUndo) {
    const memberPermissions = message.member?.permissions;
    const canUndo = !!memberPermissions?.has(PermissionFlagsBits.ManageMessages) &&
      (!banned || memberPermissions.has(PermissionFlagsBits.BanMembers)) &&
      (!hasTimeout || memberPermissions.has(PermissionFlagsBits.ModerateMembers));
    if (!canUndo) {
      await message.reply(t.aiMod.no_permission);
      return;
    }
  }

  const reason = args.slice(2).join(" ").trim() || null;
  const changed = await ModerationReviewService.changeDecision({
    targetId,
    guildId,
    feature: "ai-mod",
    expectedLabel,
    reason,
    reviewerId: message.author.id,
  });
  if (!changed) {
    await message.reply(t.aiMod.review_invalid_label);
    return;
  }

  if (!shouldUndo) {
    await message.reply(t.aiMod.review_corrected);
    return;
  }

  const { complete } = await undoModerationSanction({
    guild: message.guild!,
    target,
    timeoutUntil,
    reviewerId: message.author.id,
  });
  await message.reply(!complete ? t.aiMod.undo_partial : t.aiMod.undone);
}
