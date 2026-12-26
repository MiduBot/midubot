import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import type { Database } from "@midubot/db";
import { betterAuth } from "better-auth";
import { tanstackStartCookies } from "better-auth/tanstack-start";

export interface AuthConfig {
  BETTER_AUTH_URL: string;
  BETTER_AUTH_SECRET: string;
}

export interface AuthOptions {
  allowSignUp?: boolean;
}

export const createAuth = (
  env: AuthConfig,
  database: Database,
  options: AuthOptions = {}
) =>
  betterAuth({
    database: drizzleAdapter(database, {
      provider: "sqlite",
    }),
    trustedOrigins: [env.BETTER_AUTH_URL],
    emailAndPassword: {
      enabled: true,
      disableSignUp: !options.allowSignUp,
    },
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    plugins: [tanstackStartCookies()],
  });

export type Session = ReturnType<typeof createAuth>["$Infer"]["Session"];
