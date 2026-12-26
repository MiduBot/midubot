import type { Database } from "@midubot/db";
import { user } from "@midubot/db/schema/auth";
import { eq } from "drizzle-orm";

import { createAuth } from "./create-auth";
import type { AuthConfig } from "./create-auth";

export interface AdminSeed {
  email: string;
  password: string;
  name?: string;
}

export interface AdminSeedResult {
  created: boolean;
  userId: string;
  email: string;
}

export const seedAdmin = async (
  env: AuthConfig,
  database: Database,
  admin: AdminSeed
): Promise<AdminSeedResult> => {
  const email = admin.email.trim().toLowerCase();
  const [existing] = await database
    .select({ id: user.id, email: user.email })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  if (existing) {
    return { created: false, userId: existing.id, email: existing.email };
  }

  const auth = createAuth(env, database, { allowSignUp: true });
  const result = await auth.api.signUpEmail({
    body: {
      email,
      password: admin.password,
      name: admin.name?.trim() || "Admin",
    },
  });

  return {
    created: true,
    userId: result.user.id,
    email: result.user.email,
  };
};
