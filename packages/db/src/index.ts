import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

import type { DatabaseConfig } from "./config";
import * as schema from "./schema";

export type { DatabaseConfig } from "./config";

export const createDb = (config: DatabaseConfig) => {
  const client = createClient({
    url: config.url,
    authToken: config.authToken,
  });

  return drizzle(client, { schema });
};

export type Database = ReturnType<typeof createDb>;
