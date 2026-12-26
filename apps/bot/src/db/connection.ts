import { createDb } from "@midubot/db";
import { env } from "@/config/env";

export const db = createDb({
  url: env.TURSO_CONNECTION_URL,
  authToken: env.TURSO_AUTH_TOKEN,
});
