import type { Session } from "@midubot/auth";
import type { Database } from "@midubot/db";

export interface Context {
  session: Session | null;
  db: Database;
}
