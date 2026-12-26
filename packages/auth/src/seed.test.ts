import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { createDb } from "@midubot/db";

import { createAuth, seedAdmin } from "./index";

const authEnv = {
  BETTER_AUTH_URL: "http://localhost:3001",
  BETTER_AUTH_SECRET: "test-secret-at-least-32-characters-long",
};

const admin = {
  email: "Admin@Example.com",
  password: "AdminPass123!",
  name: "Admin",
};

const createTestDb = async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "midubot-auth-"));
  const database = createDb({
    url: `file:${path.join(dir, "test.db")}`,
    authToken: "test-token",
  });
  const migration = await Bun.file(
    new URL("../../db/src/migrations/0020_round_purifiers.sql", import.meta.url)
  ).text();
  await database.$client.executeMultiple(migration);
  return { database, dir };
};

test("blocks public sign up when no allowSignUp option is passed", async () => {
  const { database, dir } = await createTestDb();
  try {
    const auth = createAuth(authEnv, database);
    await expect(
      auth.api.signUpEmail({
        body: {
          email: "new-user@example.com",
          password: "Password123!",
          name: "New User",
        },
      })
    ).rejects.toThrow();
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("seeds an idempotent admin account that can sign in", async () => {
  const { database, dir } = await createTestDb();
  try {
    const auth = createAuth(authEnv, database);
    const first = await seedAdmin(authEnv, database, admin);
    expect(first.created).toBe(true);
    expect(first.email).toBe("admin@example.com");

    const second = await seedAdmin(authEnv, database, admin);
    expect(second.created).toBe(false);
    expect(second.userId).toBe(first.userId);

    const signIn = await auth.api.signInEmail({
      body: {
        email: "admin@example.com",
        password: admin.password,
      },
    });
    expect(signIn.user.email).toBe("admin@example.com");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
