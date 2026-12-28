import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url().default("http://localhost:3001"),
  TURSO_CONNECTION_URL: z.string().min(1),
  TURSO_AUTH_TOKEN: z.string().min(1),
});

export const ENV = envSchema.parse(process.env);
