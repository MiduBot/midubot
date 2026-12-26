import { createAuth } from "@midubot/auth";
import { createDb } from "@midubot/db";

import { ENV } from "./env.server";

export const db = createDb({
  url: ENV.TURSO_CONNECTION_URL,
  authToken: ENV.TURSO_AUTH_TOKEN,
});
export const auth = createAuth(
  {
    BETTER_AUTH_URL: ENV.BETTER_AUTH_URL,
    BETTER_AUTH_SECRET: ENV.BETTER_AUTH_SECRET,
  },
  db
);
