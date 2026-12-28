import { aiModCasesTable, jobGuardCasesTable } from "@midubot/db/schema";
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { aiCaseLabel, atSeconds, secondsToIso } from "./shared";

const listInput = z.object({
  guildId: z.string().min(1).max(64),
  source: z.enum(["ai-mod", "job-guard"]).optional(),
  status: z.enum(["pending", "resolved", "all"]).optional(),
  search: z.string().trim().max(160).optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(30).optional(),
});

export interface CaseItem {
  id: number;
  source: "ai-mod" | "job-guard";
  label: string;
  confidence: number;
  reason: string | null;
  content: string;
  actionTaken: string | null;
  deleted: boolean | null;
  platform: number | null;
  timeoutUntilMs: number | null;
  authorId: string;
  channelId: string;
  messageId: string;
  resolved: boolean;
  resolvedBy: string | null;
  resolvedAction: string | null;
  resolvedAt: string | null;
  feedbackAction: string | null;
  promptPending: boolean;
  promptError: string | null;
  createdAt: string | null;
}

interface StatsRow {
  resolved: boolean;
  total: number;
  pendingPrompts: number;
}

const searchCondition = (
  content: unknown,
  authorId: unknown,
  reason: unknown,
  term: string
): SQL =>
  sql`(instr(lower(${content}), lower(${term})) > 0 OR instr(${authorId}, ${term}) > 0 OR instr(lower(coalesce(${reason}, '')), lower(${term})) > 0)`;

const statsFrom = (rows: StatsRow[]) => {
  const pending = rows.find((row) => !row.resolved);
  const resolved = rows.find((row) => row.resolved);
  const pendingTotal = Number(pending?.total ?? 0);
  const resolvedTotal = Number(resolved?.total ?? 0);
  return {
    pending: pendingTotal,
    resolved: resolvedTotal,
    total: pendingTotal + resolvedTotal,
    pendingPrompts:
      Number(pending?.pendingPrompts ?? 0) +
      Number(resolved?.pendingPrompts ?? 0),
  };
};

export const casesRouter = {
  list: protectedProcedure
    .input(listInput)
    .handler(async ({ context, input }) => {
      const { db } = context;
      const source = input.source ?? "ai-mod";
      const status = input.status ?? "pending";
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 15;
      const term = input.search?.trim();

      const aiCreatedAt = atSeconds(aiModCasesTable.createdAt);
      const jobCreatedAt = atSeconds(jobGuardCasesTable.createdAt);

      const buildConditions = (
        guildColumn:
          | typeof aiModCasesTable.guildId
          | typeof jobGuardCasesTable.guildId,
        resolvedColumn:
          | typeof aiModCasesTable.resolved
          | typeof jobGuardCasesTable.resolved,
        contentColumn: unknown,
        authorColumn: unknown,
        reasonColumn: unknown
      ): SQL | undefined => {
        const conditions: (SQL | undefined)[] = [
          eq(guildColumn, input.guildId),
        ];
        if (status === "pending") {
          conditions.push(eq(resolvedColumn, false));
        }
        if (status === "resolved") {
          conditions.push(eq(resolvedColumn, true));
        }
        if (term) {
          conditions.push(
            searchCondition(contentColumn, authorColumn, reasonColumn, term)
          );
        }
        return and(...conditions);
      };

      const [aiStatsRows, jobStatsRows] = await Promise.all([
        db
          .select({
            resolved: aiModCasesTable.resolved,
            total: count(),
            pendingPrompts: sql<number>`coalesce(sum(case when ${aiModCasesTable.promptPending} = 1 then 1 else 0 end), 0)`,
          })
          .from(aiModCasesTable)
          .where(eq(aiModCasesTable.guildId, input.guildId))
          .groupBy(aiModCasesTable.resolved),
        db
          .select({
            resolved: jobGuardCasesTable.resolved,
            total: count(),
            pendingPrompts: sql<number>`coalesce(sum(case when ${jobGuardCasesTable.promptPending} = 1 then 1 else 0 end), 0)`,
          })
          .from(jobGuardCasesTable)
          .where(eq(jobGuardCasesTable.guildId, input.guildId))
          .groupBy(jobGuardCasesTable.resolved),
      ]);

      const stats = {
        "ai-mod": statsFrom(aiStatsRows),
        "job-guard": statsFrom(jobStatsRows),
      };

      let items: CaseItem[] = [];
      let total = 0;

      if (source === "ai-mod") {
        const where = buildConditions(
          aiModCasesTable.guildId,
          aiModCasesTable.resolved,
          aiModCasesTable.content,
          aiModCasesTable.authorId,
          aiModCasesTable.reason
        );
        const [rows, totalRows] = await Promise.all([
          db
            .select({
              id: aiModCasesTable.id,
              verdict: aiModCasesTable.verdict,
              confidence: aiModCasesTable.confidence,
              reason: aiModCasesTable.reason,
              content: aiModCasesTable.content,
              actionTaken: aiModCasesTable.actionTaken,
              platform: aiModCasesTable.platform,
              timeoutUntilMs: aiModCasesTable.timeoutUntil,
              authorId: aiModCasesTable.authorId,
              channelId: aiModCasesTable.channelId,
              messageId: aiModCasesTable.messageId,
              resolved: aiModCasesTable.resolved,
              resolvedBy: aiModCasesTable.resolvedBy,
              resolvedAction: aiModCasesTable.resolvedAction,
              resolvedAt: atSeconds(aiModCasesTable.resolvedAt),
              feedbackAction: aiModCasesTable.feedbackAction,
              promptPending: aiModCasesTable.promptPending,
              promptError: aiModCasesTable.promptError,
              at: aiCreatedAt,
            })
            .from(aiModCasesTable)
            .where(where)
            .orderBy(desc(aiCreatedAt), desc(aiModCasesTable.id))
            .limit(pageSize)
            .offset((page - 1) * pageSize),
          db.select({ total: count() }).from(aiModCasesTable).where(where),
        ]);
        const [totalRow] = totalRows;
        total = Number(totalRow?.total ?? 0);
        items = rows.map((row) => ({
          id: row.id,
          source: "ai-mod",
          label: aiCaseLabel(row.verdict),
          confidence: row.confidence,
          reason: row.reason,
          content: row.content,
          actionTaken: row.actionTaken,
          deleted: null,
          platform: row.platform,
          timeoutUntilMs: row.timeoutUntilMs,
          authorId: row.authorId,
          channelId: row.channelId,
          messageId: row.messageId,
          resolved: row.resolved,
          resolvedBy: row.resolvedBy,
          resolvedAction: row.resolvedAction,
          resolvedAt: secondsToIso(Number(row.resolvedAt)),
          feedbackAction: row.feedbackAction,
          promptPending: row.promptPending,
          promptError: row.promptError,
          createdAt: secondsToIso(Number(row.at)),
        }));
      } else {
        const where = buildConditions(
          jobGuardCasesTable.guildId,
          jobGuardCasesTable.resolved,
          jobGuardCasesTable.content,
          jobGuardCasesTable.authorId,
          jobGuardCasesTable.reason
        );
        const [rows, totalRows] = await Promise.all([
          db
            .select({
              id: jobGuardCasesTable.id,
              verdict: jobGuardCasesTable.verdict,
              confidence: jobGuardCasesTable.confidence,
              reason: jobGuardCasesTable.reason,
              content: jobGuardCasesTable.content,
              deleted: jobGuardCasesTable.deleted,
              authorId: jobGuardCasesTable.authorId,
              channelId: jobGuardCasesTable.channelId,
              messageId: jobGuardCasesTable.messageId,
              resolved: jobGuardCasesTable.resolved,
              resolvedBy: jobGuardCasesTable.resolvedBy,
              resolvedAction: jobGuardCasesTable.resolvedAction,
              resolvedAt: atSeconds(jobGuardCasesTable.resolvedAt),
              feedbackAction: jobGuardCasesTable.feedbackAction,
              promptPending: jobGuardCasesTable.promptPending,
              promptError: jobGuardCasesTable.promptError,
              at: jobCreatedAt,
            })
            .from(jobGuardCasesTable)
            .where(where)
            .orderBy(desc(jobCreatedAt), desc(jobGuardCasesTable.id))
            .limit(pageSize)
            .offset((page - 1) * pageSize),
          db.select({ total: count() }).from(jobGuardCasesTable).where(where),
        ]);
        const [totalRow] = totalRows;
        total = Number(totalRow?.total ?? 0);
        items = rows.map((row) => ({
          id: row.id,
          source: "job-guard",
          label: row.verdict === "block" ? "block" : "allow",
          confidence: row.confidence,
          reason: row.reason,
          content: row.content,
          actionTaken: null,
          deleted: row.deleted,
          platform: null,
          timeoutUntilMs: null,
          authorId: row.authorId,
          channelId: row.channelId,
          messageId: row.messageId,
          resolved: row.resolved,
          resolvedBy: row.resolvedBy,
          resolvedAction: row.resolvedAction,
          resolvedAt: secondsToIso(Number(row.resolvedAt)),
          feedbackAction: row.feedbackAction,
          promptPending: row.promptPending,
          promptError: row.promptError,
          createdAt: secondsToIso(Number(row.at)),
        }));
      }

      return { items, total, page, pageSize, source, status, stats };
    }),
};
