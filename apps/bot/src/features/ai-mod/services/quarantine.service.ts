import { eq, lt, sql } from "drizzle-orm";
import { db } from "@/db/connection";
import { aiModQuarantineTable as counts, aiModRolloutTable as rollout } from "@midubot/db/schema";

export const QUARANTINE_MESSAGE_LIMIT = 5;
const MAX_COMPLETED = 20_000;

export class QuarantineService {
  private readonly completed = new Set<string>();
  private start?: Promise<number>;

  initialize(): Promise<number> {
    return this.start ??= this.loadStart().catch((error) => {
      this.start = undefined;
      throw error;
    });
  }

  private async loadStart(): Promise<number> {
    // db:push creates tables without running the migration's seed statement.
    await db.insert(rollout).values({ id: 1 }).onConflictDoNothing();
    const [row] = await db.select().from(rollout).where(eq(rollout.id, 1));
    if (!row) throw new Error("Missing ai-mod rollout date");
    return row.startedAt;
  }

  async eligible(guildId: string, userId: string, joinedAt: number | null): Promise<boolean> {
    return joinedAt != null && !this.completed.has(`${guildId}:${userId}`) &&
      joinedAt >= await this.initialize();
  }

  async record(guildId: string, userId: string): Promise<boolean> {
    const key = `${guildId}:${userId}`;
    if (this.completed.has(key)) return false;
    // Only the first five writes return a row, even across concurrent events.
    const [row] = await db.insert(counts)
      .values({ guildId, userId, messageCount: 1 })
      .onConflictDoUpdate({
        target: [counts.guildId, counts.userId],
        set: { messageCount: sql`${counts.messageCount} + 1` },
        setWhere: lt(counts.messageCount, QUARANTINE_MESSAGE_LIMIT),
      })
      .returning({ count: counts.messageCount });

    if (!row || row.count >= QUARANTINE_MESSAGE_LIMIT) {
      if (this.completed.size >= MAX_COMPLETED) {
        this.completed.delete(this.completed.values().next().value!);
      }
      this.completed.add(key);
    }
    return !!row;
  }
}

export const quarantine = new QuarantineService();
