import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./src/migrations",
  schema: "./src/schema/index.ts",
  dialect: "turso",

  dbCredentials: {
    url: process.env.TURSO_CONNECTION_URL || "",
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
});
