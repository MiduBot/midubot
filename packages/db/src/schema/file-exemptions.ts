import { sql } from "drizzle-orm";
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

export const fileExemptionsTable = sqliteTable(
  "file_exemptions",
  {
    guildId: text("guild_id").notNull(),
    userId: text("user_id").notNull(),
    addedBy: text("added_by"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
  },
  (table) => [primaryKey({ columns: [table.guildId, table.userId] })]
);
