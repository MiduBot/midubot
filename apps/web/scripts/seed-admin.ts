import { seedAdmin } from "@midubot/auth";
import { createDb } from "@midubot/db";
import { z } from "zod";

const seedEnvSchema = z.object({
  BETTER_AUTH_URL: z.url().default("http://localhost:3001"),
  BETTER_AUTH_SECRET: z.string().min(32),
  TURSO_CONNECTION_URL: z.string().min(1),
  TURSO_AUTH_TOKEN: z.string().min(1),
  BETTER_AUTH_ADMIN_EMAIL: z.email(),
  BETTER_AUTH_ADMIN_PASSWORD: z.string().min(8),
  BETTER_AUTH_ADMIN_NAME: z.string().min(1).default("Admin"),
});

const env = seedEnvSchema.parse(process.env);
const database = createDb({
  url: env.TURSO_CONNECTION_URL,
  authToken: env.TURSO_AUTH_TOKEN,
});
const result = await seedAdmin(
  {
    BETTER_AUTH_URL: env.BETTER_AUTH_URL,
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET,
  },
  database,
  {
    email: env.BETTER_AUTH_ADMIN_EMAIL,
    password: env.BETTER_AUTH_ADMIN_PASSWORD,
    name: env.BETTER_AUTH_ADMIN_NAME,
  }
);

console.log(
  result.created
    ? `Admin user created: ${result.email}`
    : `Admin user already exists: ${result.email}`
);
