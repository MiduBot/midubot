import {
  aiChatAllowlistTable,
  aiChatConfigTable,
  aiChatFeedbackTable,
  aiModCasesTable,
  aiModIgnoredChannelsTable,
  aiModMaliciousMessagesTable,
  aiModModRolesTable,
  aiModNotifyTargetsTable,
  aiModQuarantineTable,
  aiModSelfpromoBypassChannelsTable,
  fileExemptionsTable,
  guildConfigsTable,
  jobGuardCasesTable,
  linkCooldownChannelsTable,
  logChannelsTable,
  moderationFeatureConfigsTable,
  uniqueChannelsTable,
  whitelistsTable,
} from "@midubot/db/schema";
import { and, count, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { atSeconds, parseJsonArray, secondsToIso } from "./shared";

export const settingsRouter = {
  get: protectedProcedure
    .input(z.object({ guildId: z.string().min(1).max(64) }))
    .handler(async ({ context, input }) => {
      const { db } = context;
      const { guildId } = input;

      const [
        configRows,
        featureRows,
        chatConfigRows,
        allowlistRows,
        logRows,
        whitelistRows,
        fileExemptRows,
        uniqueRows,
        cooldownRows,
        modRoleRows,
        ignoredRows,
        notifyRows,
        bypassRows,
        quarantineRows,
        maliciousRows,
        chatStatsRows,
        chatModelRows,
        pendingPromptsAi,
        pendingPromptsJob,
      ] = await Promise.all([
        db
          .select({
            language: guildConfigsTable.language,
            lineFilterEnabled: guildConfigsTable.lineFilterEnabled,
            lineFilterThreshold: guildConfigsTable.lineFilterThreshold,
            lineFilterRiskLimit: guildConfigsTable.lineFilterRiskLimit,
            lineFilterExemptChannels:
              guildConfigsTable.lineFilterExemptChannels,
            aiModEnabled: guildConfigsTable.aiModEnabled,
            linkNewcomerEnabled: guildConfigsTable.linkNewcomerEnabled,
            linkNewcomerThresholdMs: guildConfigsTable.linkNewcomerThresholdMs,
            at: atSeconds(guildConfigsTable.updatedAt),
          })
          .from(guildConfigsTable)
          .where(eq(guildConfigsTable.guildId, guildId))
          .limit(1),
        db
          .select({
            feature: moderationFeatureConfigsTable.feature,
            mode: moderationFeatureConfigsTable.mode,
            at: atSeconds(moderationFeatureConfigsTable.updatedAt),
          })
          .from(moderationFeatureConfigsTable)
          .where(eq(moderationFeatureConfigsTable.guildId, guildId)),
        db
          .select({
            enabled: aiChatConfigTable.enabled,
            channelId: aiChatConfigTable.channelId,
            mode: aiChatConfigTable.mode,
            at: atSeconds(aiChatConfigTable.createdAt),
          })
          .from(aiChatConfigTable)
          .where(eq(aiChatConfigTable.guildId, guildId))
          .limit(1),
        db
          .select({
            type: aiChatAllowlistTable.type,
            entityId: aiChatAllowlistTable.entityId,
          })
          .from(aiChatAllowlistTable)
          .where(eq(aiChatAllowlistTable.guildId, guildId)),
        db
          .select({ channelId: logChannelsTable.channelId })
          .from(logChannelsTable)
          .where(eq(logChannelsTable.guildId, guildId)),
        db
          .select({
            type: whitelistsTable.type,
            entityId: whitelistsTable.entityId,
          })
          .from(whitelistsTable)
          .where(eq(whitelistsTable.guildId, guildId)),
        db
          .select({
            userId: fileExemptionsTable.userId,
            addedBy: fileExemptionsTable.addedBy,
            at: atSeconds(fileExemptionsTable.createdAt),
          })
          .from(fileExemptionsTable)
          .where(eq(fileExemptionsTable.guildId, guildId)),
        db
          .select({
            channelId: uniqueChannelsTable.channelId,
            emoji: uniqueChannelsTable.emoji,
          })
          .from(uniqueChannelsTable)
          .where(eq(uniqueChannelsTable.guildId, guildId))
          .limit(1),
        db
          .select({
            channelId: linkCooldownChannelsTable.channelId,
            mode: linkCooldownChannelsTable.mode,
            maxLinks: linkCooldownChannelsTable.maxLinks,
            windowMs: linkCooldownChannelsTable.windowMs,
            enabled: linkCooldownChannelsTable.enabled,
          })
          .from(linkCooldownChannelsTable)
          .where(eq(linkCooldownChannelsTable.guildId, guildId)),
        db
          .select({ roleId: aiModModRolesTable.roleId })
          .from(aiModModRolesTable)
          .where(eq(aiModModRolesTable.guildId, guildId)),
        db
          .select({
            targetId: aiModIgnoredChannelsTable.targetId,
            targetType: aiModIgnoredChannelsTable.targetType,
          })
          .from(aiModIgnoredChannelsTable)
          .where(eq(aiModIgnoredChannelsTable.guildId, guildId)),
        db
          .select({
            targetId: aiModNotifyTargetsTable.targetId,
            targetType: aiModNotifyTargetsTable.targetType,
          })
          .from(aiModNotifyTargetsTable)
          .where(eq(aiModNotifyTargetsTable.guildId, guildId)),
        db
          .select({
            channelId: aiModSelfpromoBypassChannelsTable.channelId,
          })
          .from(aiModSelfpromoBypassChannelsTable)
          .where(eq(aiModSelfpromoBypassChannelsTable.guildId, guildId)),
        db
          .select({ total: count() })
          .from(aiModQuarantineTable)
          .where(eq(aiModQuarantineTable.guildId, guildId)),
        db
          .select({
            malicious: aiModMaliciousMessagesTable.malicious,
            total: count(),
          })
          .from(aiModMaliciousMessagesTable)
          .where(eq(aiModMaliciousMessagesTable.guildId, guildId))
          .groupBy(aiModMaliciousMessagesTable.malicious),
        db
          .select({
            total: count(),
            avgLatencyMs: sql<number>`coalesce(avg(${aiChatFeedbackTable.latencyMs}), 0)`,
            rated: sql<number>`coalesce(sum(case when ${aiChatFeedbackTable.rating} is not null then 1 else 0 end), 0)`,
          })
          .from(aiChatFeedbackTable)
          .where(eq(aiChatFeedbackTable.guildId, guildId)),
        db
          .select({
            model: aiChatFeedbackTable.model,
            total: count(),
            avgLatencyMs: sql<number>`coalesce(avg(${aiChatFeedbackTable.latencyMs}), 0)`,
          })
          .from(aiChatFeedbackTable)
          .where(eq(aiChatFeedbackTable.guildId, guildId))
          .groupBy(aiChatFeedbackTable.model),
        db
          .select({ total: count() })
          .from(aiModCasesTable)
          .where(
            and(
              eq(aiModCasesTable.guildId, guildId),
              eq(aiModCasesTable.promptPending, true)
            )
          ),
        db
          .select({ total: count() })
          .from(jobGuardCasesTable)
          .where(
            and(
              eq(jobGuardCasesTable.guildId, guildId),
              eq(jobGuardCasesTable.promptPending, true)
            )
          ),
      ]);

      const [config] = configRows;
      const [chatConfig] = chatConfigRows;
      const [unique] = uniqueRows;
      const [chatStats] = chatStatsRows;
      const maliciousTotal = maliciousRows.reduce(
        (sum, row) => sum + Number(row.total),
        0
      );
      const maliciousConfirmed = Number(
        maliciousRows.find((row) => row.malicious)?.total ?? 0
      );

      return {
        guild: config
          ? {
              language: config.language,
              lineFilterEnabled: config.lineFilterEnabled,
              lineFilterThreshold: config.lineFilterThreshold,
              lineFilterRiskLimit: config.lineFilterRiskLimit,
              lineFilterExemptChannels: parseJsonArray(
                config.lineFilterExemptChannels
              ),
              aiModEnabled: config.aiModEnabled,
              linkNewcomerEnabled: config.linkNewcomerEnabled,
              linkNewcomerThresholdMs: config.linkNewcomerThresholdMs,
              updatedAt: secondsToIso(Number(config.at)),
            }
          : null,
        featureConfigs: featureRows.map((row) => ({
          feature: row.feature,
          mode: row.mode,
          updatedAt: secondsToIso(Number(row.at)),
        })),
        aiChat: {
          config: chatConfig
            ? {
                enabled: chatConfig.enabled,
                channelId: chatConfig.channelId,
                mode: chatConfig.mode,
                createdAt: secondsToIso(Number(chatConfig.at)),
              }
            : null,
          allowlist: allowlistRows.map((row) => ({
            type: row.type,
            entityId: row.entityId,
          })),
          stats: {
            total: Number(chatStats?.total ?? 0),
            avgLatencyMs: Number(chatStats?.avgLatencyMs ?? 0),
            rated: Number(chatStats?.rated ?? 0),
          },
          models: chatModelRows
            .map((row) => ({
              model: row.model,
              total: Number(row.total),
              avgLatencyMs: Number(row.avgLatencyMs),
            }))
            .toSorted((a, b) => b.total - a.total)
            .slice(0, 6),
        },
        channels: {
          logChannels: logRows.map((row) => row.channelId),
          uniqueChannel: unique
            ? { channelId: unique.channelId, emoji: unique.emoji }
            : null,
          linkCooldowns: cooldownRows.map((row) => ({
            channelId: row.channelId,
            mode: row.mode,
            maxLinks: row.maxLinks,
            windowMs: row.windowMs,
            enabled: row.enabled,
          })),
        },
        permissions: {
          whitelist: whitelistRows.map((row) => ({
            type: row.type,
            entityId: row.entityId,
          })),
          fileExemptions: fileExemptRows.map((row) => ({
            userId: row.userId,
            addedBy: row.addedBy,
            createdAt: secondsToIso(Number(row.at)),
          })),
        },
        aiMod: {
          modRoles: modRoleRows.map((row) => row.roleId),
          notifyTargets: notifyRows.map((row) => ({
            targetId: row.targetId,
            targetType: row.targetType,
          })),
          ignoredChannels: ignoredRows.map((row) => ({
            targetId: row.targetId,
            targetType: row.targetType,
          })),
          selfpromoBypass: bypassRows.map((row) => row.channelId),
          quarantineCount: Number(quarantineRows[0]?.total ?? 0),
          cleanExamples: maliciousTotal - maliciousConfirmed,
          maliciousExamples: maliciousConfirmed,
        },
        pendingPrompts: {
          aiMod: Number(pendingPromptsAi[0]?.total ?? 0),
          jobGuard: Number(pendingPromptsJob[0]?.total ?? 0),
        },
      };
    }),
};
