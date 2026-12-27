import {
  aiModCasesTable,
  guildConfigsTable,
  imagesTable,
  jobGuardCasesTable,
  modActionsTable,
} from "@midubot/db/schema";
import { count, sql } from "drizzle-orm";

import { protectedProcedure } from "../index";

const ALLOWED_GUILD_ID = "741237973663612969";

interface GuildAccumulator {
  guildId: string;
  images: number;
  actions: number;
  cases: number;
  pendingCases: number;
  configured: boolean;
}

const getAccumulator = (
  map: Map<string, GuildAccumulator>,
  guildId: string
): GuildAccumulator => {
  let entry = map.get(guildId);
  if (!entry) {
    entry = {
      guildId,
      images: 0,
      actions: 0,
      cases: 0,
      pendingCases: 0,
      configured: false,
    };
    map.set(guildId, entry);
  }
  return entry;
};

export const guildsRouter = {
  list: protectedProcedure.handler(async ({ context }) => {
    const { db } = context;

    const [
      guildRows,
      imageRows,
      actionRows,
      aiCaseRows,
      jobCaseRows,
      configRows,
    ] = await Promise.all([
      db.all<{ guild_id: string }>(
        sql`SELECT guild_id FROM images UNION SELECT guild_id FROM mod_actions UNION SELECT guild_id FROM guild_configs UNION SELECT guild_id FROM ai_mod_cases UNION SELECT guild_id FROM job_guard_cases UNION SELECT guild_id FROM moderation_runs UNION SELECT guild_id FROM ai_chat_config UNION SELECT guild_id FROM log_channels UNION SELECT guild_id FROM whitelists`
      ),
      db
        .select({ guildId: imagesTable.guildId, total: count() })
        .from(imagesTable)
        .groupBy(imagesTable.guildId),
      db
        .select({ guildId: modActionsTable.guildId, total: count() })
        .from(modActionsTable)
        .groupBy(modActionsTable.guildId),
      db
        .select({
          guildId: aiModCasesTable.guildId,
          resolved: aiModCasesTable.resolved,
          total: count(),
        })
        .from(aiModCasesTable)
        .groupBy(aiModCasesTable.guildId, aiModCasesTable.resolved),
      db
        .select({
          guildId: jobGuardCasesTable.guildId,
          resolved: jobGuardCasesTable.resolved,
          total: count(),
        })
        .from(jobGuardCasesTable)
        .groupBy(jobGuardCasesTable.guildId, jobGuardCasesTable.resolved),
      db.select({ guildId: guildConfigsTable.guildId }).from(guildConfigsTable),
    ]);

    const map = new Map<string, GuildAccumulator>();
    for (const row of guildRows) {
      getAccumulator(map, row.guild_id);
    }
    for (const row of imageRows) {
      getAccumulator(map, row.guildId).images = Number(row.total);
    }
    for (const row of actionRows) {
      getAccumulator(map, row.guildId).actions = Number(row.total);
    }
    for (const row of aiCaseRows) {
      const entry = getAccumulator(map, row.guildId);
      const total = Number(row.total);
      entry.cases += total;
      if (!row.resolved) {
        entry.pendingCases += total;
      }
    }
    for (const row of jobCaseRows) {
      const entry = getAccumulator(map, row.guildId);
      const total = Number(row.total);
      entry.cases += total;
      if (!row.resolved) {
        entry.pendingCases += total;
      }
    }
    for (const row of configRows) {
      getAccumulator(map, row.guildId).configured = true;
    }

    const items = [...map.values()]
      .filter((entry) => entry.guildId === ALLOWED_GUILD_ID)
      .map((entry) => ({
        ...entry,
        weight: entry.actions + entry.images * 2 + entry.cases * 3,
      }))
      .toSorted(
        (a, b) => b.weight - a.weight || a.guildId.localeCompare(b.guildId)
      )
      .map(({ weight: _weight, ...entry }) => entry);

    return { items };
  }),
};
