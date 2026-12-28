import { imagesTable } from "@midubot/db/schema";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { protectedProcedure } from "../index";
import { atSeconds, secondsToIso } from "./shared";

const listInput = z.object({
  guildId: z.string().min(1).max(64),
  search: z.string().trim().max(120).optional(),
  page: z.number().int().min(1).optional(),
  pageSize: z.number().int().min(1).max(48).optional(),
});

export const imagesRouter = {
  list: protectedProcedure
    .input(listInput)
    .handler(async ({ context, input }) => {
      const { db } = context;
      const page = input.page ?? 1;
      const pageSize = input.pageSize ?? 24;
      const term = input.search?.trim();
      const createdAt = atSeconds(imagesTable.createdAt);

      const filters = term
        ? and(
            eq(imagesTable.guildId, input.guildId),
            sql`instr(lower(${imagesTable.name}), lower(${term})) > 0`
          )
        : eq(imagesTable.guildId, input.guildId);

      const [rows, totalRows, coverageRows] = await Promise.all([
        db
          .select({
            id: imagesTable.id,
            name: imagesTable.name,
            url: imagesTable.url,
            width: imagesTable.width,
            height: imagesTable.height,
            hash: imagesTable.hash,
            phash: imagesTable.phash,
            ahash: imagesTable.ahash,
            colorSig: imagesTable.colorSig,
            at: createdAt,
          })
          .from(imagesTable)
          .where(filters)
          .orderBy(desc(createdAt), desc(imagesTable.id))
          .limit(pageSize)
          .offset((page - 1) * pageSize),
        db.select({ total: count() }).from(imagesTable).where(filters),
        db
          .select({
            total: count(),
            complete: sql<number>`coalesce(sum(case when ${imagesTable.phash} is not null and ${imagesTable.ahash} is not null and ${imagesTable.colorSig} is not null then 1 else 0 end), 0)`,
          })
          .from(imagesTable)
          .where(eq(imagesTable.guildId, input.guildId)),
      ]);

      const [coverage] = coverageRows;

      return {
        items: rows.map((row) => ({
          id: row.id,
          name: row.name,
          url: row.url,
          width: row.width,
          height: row.height,
          hash: row.hash,
          phash: row.phash,
          ahash: row.ahash,
          colorSig: row.colorSig,
          createdAt: secondsToIso(Number(row.at)),
        })),
        total: Number(totalRows[0]?.total ?? 0),
        page,
        pageSize,
        coverage: {
          total: Number(coverage?.total ?? 0),
          complete: Number(coverage?.complete ?? 0),
        },
      };
    }),
};
