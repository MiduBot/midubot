import { modActionsTable, modNotesTable } from "@midubot/db/schema";
import { and, count, desc, eq, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { atSeconds, nowSeconds, secondsToIso } from "./shared";

const listInput = z.object({
  guildId: z.string().min(1).max(64),
  actionType: z.string().trim().max(64).optional(),
  search: z.string().trim().max(160).optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(50).optional(),
});

const notesInput = z.object({
  guildId: z.string().min(1).max(64),
  search: z.string().trim().max(160).optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(50).optional(),
});

export const activityRouter = {
  counts: protectedProcedure
    .input(z.object({ guildId: z.string().min(1).max(64) }))
    .handler(async ({ context, input }) => {
      const { db } = context;
      const [actionRows, noteRows] = await Promise.all([
        db
          .select({ total: count() })
          .from(modActionsTable)
          .where(eq(modActionsTable.guildId, input.guildId)),
        db
          .select({ total: count() })
          .from(modNotesTable)
          .where(eq(modNotesTable.guildId, input.guildId)),
      ]);
      return {
        actions: Number(actionRows[0]?.total ?? 0),
        notes: Number(noteRows[0]?.total ?? 0),
      };
    }),

  list: protectedProcedure
    .input(listInput)
    .handler(async ({ context, input }) => {
      const { db } = context;
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 20;
      const term = input.search?.trim();
      const createdAt = atSeconds(modActionsTable.createdAt);
      const since7 = nowSeconds() - 7 * 86_400;

      const conditions: (SQL | undefined)[] = [
        eq(modActionsTable.guildId, input.guildId),
      ];
      if (input.actionType) {
        conditions.push(eq(modActionsTable.actionType, input.actionType));
      }
      if (term) {
        conditions.push(
          sql`(instr(${modActionsTable.targetUserId}, ${term}) > 0 OR instr(coalesce(${modActionsTable.executorId}, ''), ${term}) > 0 OR instr(lower(coalesce(${modActionsTable.reason}, '')), lower(${term})) > 0)`
        );
      }
      const where = and(...conditions);

      const [rows, totalRows, statsRows, breakdownRows] = await Promise.all([
        db
          .select({
            id: modActionsTable.id,
            actionType: modActionsTable.actionType,
            executorId: modActionsTable.executorId,
            targetUserId: modActionsTable.targetUserId,
            reason: modActionsTable.reason,
            detail: modActionsTable.detail,
            at: createdAt,
          })
          .from(modActionsTable)
          .where(where)
          .orderBy(desc(createdAt), desc(modActionsTable.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize),
        db.select({ total: count() }).from(modActionsTable).where(where),
        db
          .select({
            total: count(),
            last7d: sql<number>`coalesce(sum(case when ${createdAt} >= ${since7} then 1 else 0 end), 0)`,
          })
          .from(modActionsTable)
          .where(eq(modActionsTable.guildId, input.guildId)),
        db
          .select({ actionType: modActionsTable.actionType, total: count() })
          .from(modActionsTable)
          .where(eq(modActionsTable.guildId, input.guildId))
          .groupBy(modActionsTable.actionType),
      ]);

      return {
        items: rows.map((row) => ({
          id: row.id,
          actionType: row.actionType,
          executorId: row.executorId,
          targetUserId: row.targetUserId,
          reason: row.reason,
          detail: row.detail,
          createdAt: secondsToIso(Number(row.at)),
        })),
        total: Number(totalRows[0]?.total ?? 0),
        page,
        pageSize,
        stats: {
          total: Number(statsRows[0]?.total ?? 0),
          last7d: Number(statsRows[0]?.last7d ?? 0),
          breakdown: breakdownRows
            .map((row) => ({
              actionType: row.actionType,
              total: Number(row.total),
            }))
            .toSorted((a, b) => b.total - a.total),
        },
      };
    }),

  notes: protectedProcedure
    .input(notesInput)
    .handler(async ({ context, input }) => {
      const { db } = context;
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 20;
      const term = input.search?.trim();
      const createdAt = atSeconds(modNotesTable.createdAt);

      const conditions: (SQL | undefined)[] = [
        eq(modNotesTable.guildId, input.guildId),
      ];
      if (term) {
        conditions.push(
          sql`(instr(lower(${modNotesTable.content}), lower(${term})) > 0 OR instr(${modNotesTable.targetUserId}, ${term}) > 0 OR instr(${modNotesTable.authorId}, ${term}) > 0)`
        );
      }
      const where = and(...conditions);

      const [rows, totalRows] = await Promise.all([
        db
          .select({
            id: modNotesTable.id,
            targetUserId: modNotesTable.targetUserId,
            authorId: modNotesTable.authorId,
            content: modNotesTable.content,
            at: createdAt,
          })
          .from(modNotesTable)
          .where(where)
          .orderBy(desc(createdAt), desc(modNotesTable.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize),
        db.select({ total: count() }).from(modNotesTable).where(where),
      ]);

      return {
        items: rows.map((row) => ({
          id: row.id,
          targetUserId: row.targetUserId,
          authorId: row.authorId,
          content: row.content,
          createdAt: secondsToIso(Number(row.at)),
        })),
        total: Number(totalRows[0]?.total ?? 0),
        page,
        pageSize,
      };
    }),
};
