import { z } from "zod";

const OWNER_ID = "398321973404368927";
const DECISION_MODEL = "nvidia/nemotron-3.5-decision-8b";

function parseDecisionModel(value: string | undefined): typeof DECISION_MODEL | undefined {
  const model = value?.trim().replace(/^(["'])(.*)\1$/, "$2").trim().toLowerCase();
  if (!model) return undefined;
  if (model === DECISION_MODEL || model === "nemotron-3.5-decision-8b") return DECISION_MODEL;

  // The logger depends on env. Never print the supplied value during startup.
  console.warn(`Unsupported AI_MOD_DECISION_MODEL. Expected ${DECISION_MODEL}. Using AI_MODEL for moderation.`);
  return undefined;
}

const envSchema = z.object({
  DISCORD_TOKEN: z.string().min(1, "DISCORD_TOKEN is required"),
  DISCORD_PREFIX: z.string().default("m!"),
  DISCORD_CLIENT_ID: z.string().optional(),
  TURSO_CONNECTION_URL: z.string().min(1, "TURSO_CONNECTION_URL is required"),
  TURSO_AUTH_TOKEN: z.string().min(1, "TURSO_AUTH_TOKEN is required"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  LOG_LEVEL: z.enum(["error", "warn", "info", "http", "verbose", "debug", "silly"]).default("info"),
  HEALTH_PORT: z.coerce.number().int().positive().default(3000),
  AI_API_URL: z.url().optional(),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default("deepseek-v4-flash"),
  AI_MOD_DECISION_MODEL: z.string().optional().transform(parseDecisionModel),
  AI_MOD_DECISION_FALLBACK: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  AI_MOD_AUTO_BAN: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  AI_MOD_VISION_MODEL: z.string().min(1).optional(),
  AI_CHAT_MODEL: z.string().min(1).optional(),
  AI_CHAT_VISION_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  JOB_CHANNEL_ID: z.string().optional(),
  SUPERDEV: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);

const extraIds = env.SUPERDEV
  ? env.SUPERDEV.split(",").map((id) => id.trim()).filter(Boolean)
  : [];

export const superdevs: string[] = [OWNER_ID, ...extraIds];

export function isSuperdev(userId: string): boolean {
  return superdevs.includes(userId);
}
