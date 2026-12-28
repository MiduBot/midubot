import {
  aiChatFeedbackTable,
  aiModCasesTable,
  botInstanceTable,
  imagesTable,
  jobGuardCasesTable,
  modActionsTable,
  moderationFeatureConfigsTable,
  moderationRunsTable,
} from "@midubot/db/schema";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { aiCaseLabel, atSeconds, nowSeconds, secondsToIso } from "./shared";

const DAY_SECONDS = 86_400;
const CHART_DAYS = 14;

const dateKey = (seconds: number): string =>
  new Date(seconds * 1000).toISOString().slice(0, 10);

interface ChartRow {
  actionType: string;
  at: number;
}

const buildDailyData = (rows: ChartRow[], chartStart: number) => {
  const dailyMap = new Map<string, Record<string, number>>();
  for (let index = 0; index < CHART_DAYS; index += 1) {
    dailyMap.set(dateKey(chartStart + index * DAY_SECONDS), {});
  }
  const totalsByType = new Map<string, number>();
  for (const row of rows) {
    const bucket = dailyMap.get(dateKey(Number(row.at)));
    if (bucket) {
      bucket[row.actionType] = (bucket[row.actionType] ?? 0) + 1;
    }
    totalsByType.set(
      row.actionType,
      (totalsByType.get(row.actionType) ?? 0) + 1
    );
  }
  const daily = [...dailyMap.entries()].map(([date, counts]) => ({
    date,
    total: Object.values(counts).reduce((sum, value) => sum + value, 0),
    counts,
  }));
  const breakdown = [...totalsByType.entries()]
    .map(([actionType, total]) => ({ actionType, total }))
    .toSorted((a, b) => b.total - a.total);
  return { daily, breakdown };
};

interface AiPendingRow {
  id: number;
  verdict: number;
  confidence: number;
  actionTaken: string | null;
  content: string;
  authorId: string;
  at: number;
}

interface JobPendingRow {
  id: number;
  verdict: string;
  confidence: number;
  deleted: boolean;
  content: string;
  authorId: string;
  at: number;
}

const combinePendingCases = (
  aiRows: AiPendingRow[],
  jobRows: JobPendingRow[]
) => {
  const aiCases = aiRows.map((row) => ({
    id: row.id,
    source: "ai-mod" as const,
    label: aiCaseLabel(row.verdict),
    confidence: row.confidence,
    actionTaken: row.actionTaken,
    content: row.content,
    authorId: row.authorId,
    createdAt: secondsToIso(Number(row.at)),
  }));
  const jobCases = jobRows.map((row) => ({
    id: row.id,
    source: "job-guard" as const,
    label: row.verdict,
    confidence: row.confidence,
    actionTaken: row.deleted ? "Mensaje eliminado" : "Solo alerta (revisar)",
    content: row.content,
    authorId: row.authorId,
    createdAt: secondsToIso(Number(row.at)),
  }));
  return [...aiCases, ...jobCases]
    .toSorted((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))
    .slice(0, 5);
};

interface ResolvedStatsRow {
  resolved: boolean;
  total: number;
  pendingPrompts: number;
}

const resolvedCount = (rows: ResolvedStatsRow[], resolved: boolean): number =>
  Number(rows.find((row) => row.resolved === resolved)?.total ?? 0);

const pendingPromptCount = (rows: ResolvedStatsRow[]): number =>
  rows.reduce((sum, row) => sum + Number(row.pendingPrompts), 0);

export const overviewRouter = {
  get: protectedProcedure
    .input(z.object({ guildId: z.string().min(1).max(64) }))
    .handler(async ({ context, input }) => {
      const { db } = context;
      const { guildId } = input;
      const now = nowSeconds();
      const today = new Date();
      const todayStart = Math.floor(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate()
        ) / 1000
      );
      const chartStart = todayStart - (CHART_DAYS - 1) * DAY_SECONDS;
      const since7 = now - 7 * DAY_SECONDS;
      const since24h = now - DAY_SECONDS;

      const actionCreated = atSeconds(modActionsTable.createdAt);
      const runCreated = atSeconds(moderationRunsTable.createdAt);

      const [
        imageStatsRows,
        actionStatsRows,
        aiCaseStats,
        jobCaseStats,
        chatStatsRows,
        chartRows,
        recentActionRows,
        aiPendingRows,
        jobPendingRows,
        botRows,
        runRows,
        featureConfigRows,
      ] = await Promise.all([
        db
          .select({
            total: count(),
            complete: sql<number>`coalesce(sum(case when ${imagesTable.phash} is not null and ${imagesTable.ahash} is not null and ${imagesTable.colorSig} is not null then 1 else 0 end), 0)`,
          })
          .from(imagesTable)
          .where(eq(imagesTable.guildId, guildId)),
        db
          .select({
            total: count(),
            last7: sql<number>`coalesce(sum(case when ${actionCreated} >= ${since7} then 1 else 0 end), 0)`,
          })
          .from(modActionsTable)
          .where(eq(modActionsTable.guildId, guildId)),
        db
          .select({
            resolved: aiModCasesTable.resolved,
            total: count(),
            pendingPrompts: sql<number>`coalesce(sum(case when ${aiModCasesTable.promptPending} = 1 then 1 else 0 end), 0)`,
          })
          .from(aiModCasesTable)
          .where(eq(aiModCasesTable.guildId, guildId))
          .groupBy(aiModCasesTable.resolved),
        db
          .select({
            resolved: jobGuardCasesTable.resolved,
            total: count(),
            pendingPrompts: sql<number>`coalesce(sum(case when ${jobGuardCasesTable.promptPending} = 1 then 1 else 0 end), 0)`,
          })
          .from(jobGuardCasesTable)
          .where(eq(jobGuardCasesTable.guildId, guildId))
          .groupBy(jobGuardCasesTable.resolved),
        db
          .select({
            total: count(),
            avgLatencyMs: sql<number>`coalesce(avg(${aiChatFeedbackTable.latencyMs}), 0)`,
            models: sql<number>`count(distinct ${aiChatFeedbackTable.model})`,
            rated: sql<number>`coalesce(sum(case when ${aiChatFeedbackTable.rating} is not null then 1 else 0 end), 0)`,
          })
          .from(aiChatFeedbackTable)
          .where(eq(aiChatFeedbackTable.guildId, guildId)),
        db
          .select({
            actionType: modActionsTable.actionType,
            at: actionCreated,
          })
          .from(modActionsTable)
          .where(
            and(
              eq(modActionsTable.guildId, guildId),
              sql`${actionCreated} >= ${chartStart}`
            )
          ),
        db
          .select({
            id: modActionsTable.id,
            actionType: modActionsTable.actionType,
            executorId: modActionsTable.executorId,
            targetUserId: modActionsTable.targetUserId,
            reason: modActionsTable.reason,
            at: actionCreated,
          })
          .from(modActionsTable)
          .where(eq(modActionsTable.guildId, guildId))
          .orderBy(desc(actionCreated), desc(modActionsTable.id))
          .limit(8),
        db
          .select({
            id: aiModCasesTable.id,
            verdict: aiModCasesTable.verdict,
            confidence: aiModCasesTable.confidence,
            actionTaken: aiModCasesTable.actionTaken,
            content: aiModCasesTable.content,
            authorId: aiModCasesTable.authorId,
            at: atSeconds(aiModCasesTable.createdAt),
          })
          .from(aiModCasesTable)
          .where(
            and(
              eq(aiModCasesTable.guildId, guildId),
              eq(aiModCasesTable.resolved, false)
            )
          )
          .orderBy(
            desc(atSeconds(aiModCasesTable.createdAt)),
            desc(aiModCasesTable.id)
          )
          .limit(4),
        db
          .select({
            id: jobGuardCasesTable.id,
            verdict: jobGuardCasesTable.verdict,
            confidence: jobGuardCasesTable.confidence,
            deleted: jobGuardCasesTable.deleted,
            content: jobGuardCasesTable.content,
            authorId: jobGuardCasesTable.authorId,
            at: atSeconds(jobGuardCasesTable.createdAt),
          })
          .from(jobGuardCasesTable)
          .where(
            and(
              eq(jobGuardCasesTable.guildId, guildId),
              eq(jobGuardCasesTable.resolved, false)
            )
          )
          .orderBy(
            desc(atSeconds(jobGuardCasesTable.createdAt)),
            desc(jobGuardCasesTable.id)
          )
          .limit(4),
        db
          .select({
            instanceId: botInstanceTable.instanceId,
            at: atSeconds(botInstanceTable.claimedAt),
          })
          .from(botInstanceTable)
          .limit(1),
        db
          .select({ feature: moderationRunsTable.feature, total: count() })
          .from(moderationRunsTable)
          .where(
            and(
              eq(moderationRunsTable.guildId, guildId),
              sql`${runCreated} >= ${since24h}`
            )
          )
          .groupBy(moderationRunsTable.feature),
        db
          .select({
            feature: moderationFeatureConfigsTable.feature,
            mode: moderationFeatureConfigsTable.mode,
          })
          .from(moderationFeatureConfigsTable)
          .where(eq(moderationFeatureConfigsTable.guildId, guildId)),
      ]);

      const [imageStats] = imageStatsRows;
      const [actionStats] = actionStatsRows;
      const [chatStats] = chatStatsRows;
      const [botRow] = botRows;

      const dailyData = buildDailyData(chartRows, chartStart);
      const pendingCases = combinePendingCases(aiPendingRows, jobPendingRows);
      const pendingPrompts =
        pendingPromptCount(aiCaseStats) + pendingPromptCount(jobCaseStats);

      return {
        summary: {
          images: {
            total: Number(imageStats?.total ?? 0),
            complete: Number(imageStats?.complete ?? 0),
          },
          actions: {
            total: Number(actionStats?.total ?? 0),
            last7d: Number(actionStats?.last7 ?? 0),
          },
          cases: {
            aiPending: resolvedCount(aiCaseStats, false),
            aiResolved: resolvedCount(aiCaseStats, true),
            jobPending: resolvedCount(jobCaseStats, false),
            jobResolved: resolvedCount(jobCaseStats, true),
            pendingPrompts,
          },
          chat: {
            total: Number(chatStats?.total ?? 0),
            avgLatencyMs: Number(chatStats?.avgLatencyMs ?? 0),
            models: Number(chatStats?.models ?? 0),
            rated: Number(chatStats?.rated ?? 0),
          },
        },
        daily: dailyData.daily,
        breakdown: dailyData.breakdown,
        recentActions: recentActionRows.map((row) => ({
          id: row.id,
          actionType: row.actionType,
          executorId: row.executorId,
          targetUserId: row.targetUserId,
          reason: row.reason,
          createdAt: secondsToIso(Number(row.at)),
        })),
        pendingCases,
        system: {
          botInstance: botRow
            ? {
                instanceId: botRow.instanceId,
                claimedAt: secondsToIso(Number(botRow.at)),
              }
            : null,
          runs24h: runRows.map((row) => ({
            feature: row.feature,
            total: Number(row.total),
          })),
          featureConfigs: featureConfigRows.map((row) => ({
            feature: row.feature,
            mode: row.mode,
          })),
          pendingPrompts,
        },
      };
    }),
};

export const systemRouter = {
  status: protectedProcedure.handler(async ({ context }) => {
    const [row] = await context.db
      .select({
        instanceId: botInstanceTable.instanceId,
        at: atSeconds(botInstanceTable.claimedAt),
      })
      .from(botInstanceTable)
      .limit(1);

    return {
      botInstance: row
        ? {
            instanceId: row.instanceId,
            claimedAt: secondsToIso(Number(row.at)),
          }
        : null,
    };
  }),
};
