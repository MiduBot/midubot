# Turborepo + Better-T-Stack Monorepo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move Midubot into a Bun workspaces Turborepo monorepo with `apps/bot`, shared `packages/db`, and a Better-T-Stack TanStack Start web app sharing the database and auth.

**Architecture:** Root Bun workspaces (`apps/*`, `packages/*`) with Turborepo delegating existing and new scripts. The bot keeps its current source/tests in `apps/bot`; database schema, migrations, Drizzle client, and Better Auth schema move to `packages/db`. `apps/web` is generated from Better-T-Stack with TanStack Start, oRPC, Better Auth, Tailwind/shadcn UI, and new-code Ultracite tooling, using root `.env` + zod instead of Varlock.

**Tech Stack:** Bun 1.5, TypeScript 6, Turborepo 2.11.17, Drizzle ORM/Kit 1.0.0-rc.6, Turso/libSQL, Discord.js, TanStack Start/Router/Query/Form, oRPC, Better Auth 1.7.30, Tailwind v4/shadcn, Ultracite 8.3.2, oxlint/oxfmt.

**Spec:** `docs/superpowers/specs/2026-12-22-turborepo-monorepo-better-t-stack-design.md`

## Global Constraints

- Bot name stays `midubot`, version stays `3.13.0`; bot keeps runtime Bun behavior and existing `@/*` alias.
- Shared database env names stay `TURSO_CONNECTION_URL` and `TURSO_AUTH_TOKEN`; root `.env` remains the local env source.
- Better-T-Stack stack uses `backend: self`, `runtime: none` (BTS restriction), `database: sqlite`, `orm: drizzle`, `dbSetup: turso` manual, `api: orpc`, `auth: better-auth`, `payments: none`, `addons: turborepo, oxlint, ultracite`, `examples: none`, deploys `none`.
- Package scopes are `@midubot/*`; web package name is `web`.
- Drizzle ORM and drizzle-kit are `1.0.0-rc.6` workspace-wide; existing migrations must remain valid.
- Ultracite applies to `apps/web` and new `packages/*`; `apps/bot` keeps its legacy oxlint config and `lint:deprecated` check.
- Do not rewrite bot application logic or add dashboard analytics features.
- Do not commit unless the user asks.
- Use `bun` for installs/scripts; verify with real commands after each task.

## Review Focus

- Bot container starts with platform-injected env and no root `.env`: Turbo must pass `DISCORD_*`, `TURSO_*`, `AI_*`, `NODE_ENV`, `LOG_LEVEL`, `HEALTH_PORT`, `JOB_CHANNEL_ID`, `SUPERDEV` through `start`/runtime tasks.
- Existing `db.query.*` relational calls and all 20 existing migrations must keep working after Drizzle 1.0 RC and schema move; auth migration must apply after them.
- `apps/web` must build in CI without runtime secrets; env validation must only run when server code executes, not during Vite build.
- Root Ultracite `check`/`fix` must ignore `apps/bot/**`; bot legacy lint must still run from `apps/bot`.
- Turbo must cache bot/web builds correctly (`dist/**`) and never cache `db:*`, `start`, `dev`, or `ai:eval`; second identical build should hit cache.

---

### Task 1: Root Bun workspace + move bot to `apps/bot` + bot-only Turborepo

**Files:**
- Create: `apps/bot/` by moving `src/`, `tests/`, `scripts/ai-chat-eval.ts`, `tsdown.config.ts`, `tsconfig.json`, `tests/tsconfig.json`
- Move: root `oxlint.config.ts` -> `apps/bot/oxlint.config.ts` (bot config)
- Create: `apps/bot/package.json`, `apps/bot/bunfig.toml`
- Create: root `package.json`, `turbo.json`, `bunfig.toml`, `.gitignore` updates
- Keep: `docs/`, `public/`, `.env.example`, `Dockerfile`, `Procfile`, `docker-compose.yml`, `README.md`, `AGENTS.md`

**Interfaces:**
- Consumes: existing bot scripts/deps from current root `package.json`.
- Produces:
  - Root scripts: `build`, `dev`, `dev:bot`, `start`, `test`, `lint`, `typecheck`, `check-types`, `ai:eval`, `db:generate`, `db:migrate`, `db:push`, `db:studio`, `check`, `fix` (db/average scripts may initially be placeholders until Task 2; keep bot scripts working in this task).
  - `apps/bot/package.json`: `"name": "midubot"`, `"version": "3.13.0"`, bot scripts `build:dev`, `build`, `dev`, `start`, `ai:eval`, `test`, `lint`, `lint:deprecated`, `check-types`, `typecheck` (alias or keep both), bot dependencies/devDependencies.
  - Root `package.json`: `"name": "midubot-monorepo"`, `"private": true`, `"workspaces": { "packages": ["apps/*", "packages/*"], "catalog": { ...shared versions... } }`, `packageManager: "bun@1.5.0"`, root `devDependencies.turbo` pinned `2.11.17`.

- [ ] **Step 1: Create workspace directories and move bot files**

Move with `git mv` (or shell move preserving history) `src`, `tests`, `scripts/ai-chat-eval.ts`, `tsdown.config.ts`, `tsconfig.json`, `tests/tsconfig.json`, `oxlint.config.ts` under `apps/bot/`. Move `[test] preload` from root `bunfig.toml` to `apps/bot/bunfig.toml`; root `bunfig.toml` keeps `[install] auto = "fallback"`.

- [ ] **Step 2: Split package manifests**

Create `apps/bot/package.json` from current manifest with name/version unchanged and scripts:
`build:dev`, `build`, `dev`, `start`, `ai:eval`, `test`, `lint`, `lint:deprecated`, `check-types` (plus `typecheck` alias for local use) targeting `tsc --noEmit`. Remove db scripts and `drizzle-kit` from the bot package; they belong to `packages/db` in Task 2. Bot dependencies remain as before; devDeps retain `@types/bun`, `@types/node`, `@types/pg`, `dotenv`, `oxlint`, `oxlint-tsgolint`, `tsdown`, `typescript`; Drizzle deps stay in catalog/workspace as needed.

Create root `package.json` with workspaces + catalog (BTS catalog values adjusted to existing pins where needed), root `devDependencies`: `turbo: "2.11.17"`, and scripts delegating to Turbo (`turbo run build`, etc.) plus `dev:bot` filter `-F midubot`. For scripts owned by future packages (db tasks/web), wire root scripts to Turbo commands that resolve to packages when present; verification in this task focuses on bot commands.

Update `.gitignore`: keep existing entries, add `.turbo`, `apps/web/src/routeTree.gen.ts`, `local.db*`, `packages/*/dist`, `apps/*/dist` covered by existing `dist`.

- [ ] **Step 3: Add root `turbo.json`**

Tasks:
- `build`: `dependsOn: ["^build"]`, `outputs: ["dist/**"]`, `inputs: ["$TURBO_DEFAULT$", ".env*"]`
- `lint`: `dependsOn: ["^lint"]`
- `check-types`: `dependsOn: ["^check-types"]`, `outputs: ["dist/**"]`
- `test`: depends on workspace deps `^build` only if needed (bot tests don't need build; empty config cacheable)
- `dev`, `start`, `serve`, `db:studio`: `cache: false`, `persistent: true`; `start`/`dev`/`serve` `passThroughEnv: ["*"]`
- `db:push`, `db:generate`, `db:migrate`, `ai:eval`: `cache: false`; db tasks `interactive: true`; `ai:eval` `passThroughEnv: ["*"]`
- `globalEnv`: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NODE_ENV`, `TURSO_CONNECTION_URL`, `TURSO_AUTH_TOKEN`, `DISCORD_TOKEN`, `DISCORD_PREFIX`, `DISCORD_CLIENT_ID`, `LOG_LEVEL`, `HEALTH_PORT`, `AI_API_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_MOD_DECISION_MODEL`, `AI_MOD_DECISION_FALLBACK`, `AI_MOD_AUTO_BAN`, `AI_MOD_VISION_MODEL`, `AI_CHAT_MODEL`, `AI_CHAT_VISION_ENABLED`, `JOB_CHANNEL_ID`, `SUPERDEV`
- `globalDependencies`: `[".env*", "apps/*/.env*", "packages/*/.env*"]`

- [ ] **Step 4: Verify bot workspace**

Run: `bun install` (generates workspace lockfile), then:
`bun run typecheck`, `bun run lint`, `bun run test`, `bun run build`.
Expected: all pass; `apps/bot/dist` exists; `bun run build` second run shows Turbo cache hit for `midubot#build`.

- [ ] **Step 5: Check Turbo task wiring**

Run: `bunx turbo run start --dry=json` and `bunx turbo run db:push --dry=json` (db task may have no packages until Task 2; record result).
Expected: `start` wires `midubot#start`, persistent/cache false, passthrough env; no recursion errors.

---

### Task 2: Extract `packages/db`, upgrade Drizzle 1.0 RC, add Better Auth schema/migration

**Files:**
- Move: `src/db/schema/*` (from `apps/bot/src/db/schema`) -> `packages/db/src/schema/*`
- Move: root `drizzle/` migrations + `meta/` -> `packages/db/src/migrations/`
- Move/adapt: root `drizzle.config.ts` -> `packages/db/drizzle.config.ts`
- Create: `packages/db/package.json`, `packages/db/tsconfig.json`, `packages/db/.gitignore`, `packages/db/src/index.ts`, `packages/db/src/config.ts`, `packages/db/src/relations.ts`, `packages/db/src/schema/auth.ts`, updated `packages/db/src/schema/index.ts`
- Create: `apps/bot/src/db/connection.ts`
- Modify: bot source/test imports `@/db/schema` -> `@midubot/db/schema` (34 occurrences)
- Modify: workspace dependencies/catalog for `drizzle-orm`/`drizzle-kit` 1.0.0-rc.6, `@libsql/client` 0.18.0, `libsql` 0.5.29; root/bot.turbo db scripts

**Interfaces:**
- Consumes: existing schema table exports and migrations; root `TURSO_CONNECTION_URL`, `TURSO_AUTH_TOKEN`; bot `env` zod object.
- Produces:
  - `@midubot/db` exports:
    - `createDb(config: DatabaseConfig): Database`
    - `type DatabaseConfig = { url: string; authToken: string }`
    - `type Database = ReturnType<typeof createDb>`
    - exports `.` and `./schema` (schema index) plus `./*` as BTS style.
  - Schema index exports all existing table objects plus auth tables `user`, `session`, `account`, `verification` and `authRelations`.
  - `apps/bot/src/db/connection.ts`: `export const db = createDb({ url: env.TURSO_CONNECTION_URL, authToken: env.TURSO_AUTH_TOKEN })`; import path `@/db/connection` unchanged for tests.

- [ ] **Step 1: Create `packages/db` package and move schema/migrations**

Move existing schema files to `packages/db/src/schema/`; create auth schema from Better-T-Stack template at `packages/db/src/schema/auth.ts` (Drizzle 1.0 `sqliteTable`, `defineRelationsPart`), export all from `schema/index.ts`. Move `drizzle/` contents to `packages/db/src/migrations/`.

`packages/db/drizzle.config.ts`:
```ts
import "dotenv/config";
import { defineConfig } from "drizzle-kit";
export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./src/migrations",
  dialect: "turso",
  dbCredentials: {
    url: process.env.TURSO_CONNECTION_URL || "",
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
});
```

`packages/db/src/config.ts`: `export type DatabaseConfig = { url: string; authToken: string };`
`packages/db/src/relations.ts`: `export const relations = { ...defineRelations(schema), ...schema.authRelations };`
`packages/db/src/index.ts`: libsql client + `drizzle({ client, relations })`, export `createDb`, `Database`, `DatabaseConfig`; re-export types/schema as needed.

`packages/db/package.json` scripts: `check-types: "tsc -b"`, `build: "tsc -b"`, `db:generate`, `db:migrate`, `db:push`, `db:studio`, `lint` (added in Task 4). Exports `".": "./src/index.ts"`, `"./schema": "./src/schema/index.ts"`, `"./*": "./src/*.ts"`. Dependencies `@libsql/client`, `drizzle-orm`, `zod` (catalog); devDeps `drizzle-kit`, `typescript`, `@midubot/config`, `dotenv`.

`packages/db/tsconfig.json`: BTS composite/declaration config extending `@midubot/config/tsconfig.base.json`, includes `src/**/*.ts`.

- [ ] **Step 2: Update bot adapter and imports**

Replace `apps/bot/src/db/connection.ts` with adapter calling `createDb`. Remove moved `apps/bot/src/db/schema` directory. Rewrite imports `from "@/db/schema"` -> `from "@midubot/db/schema"` in bot `src` and `tests`; keep `@/db/connection` imports/mocks untouched.

- [ ] **Step 3: Upgrade workspace Drizzle deps and generate auth migration**

Set workspace/bot/root catalog Drizzle ORM and drizzle-kit to `1.0.0-rc.6` (align BTS template), keep `@libsql/client` 0.18.0/libsql 0.5.29 catalog values. Run `bun install`. Then run `bunx drizzle-kit generate` from `packages/db` (or root `bun run db:generate` after Task 1 wiring) with env present/dummy URL.
Expected: one new `0020_*.sql` migration for auth tables; existing 20 migrations + `meta/_journal.json` updated; no drift changes to existing schema.

- [ ] **Step 4: Verify existing migrations + new migration apply locally**

Run drizzle-kit migrate against a temporary local libsql/SQLite file (`TURSO_CONNECTION_URL=file:/tmp/opencode/midubot-migrate.db TURSO_AUTH_TOKEN=dummy` from `packages/db`), then inspect DB has existing tables + `user`, `session`, `account`, `verification`.
Expected: migrations 0000–0020 apply with exit 0; auth tables exist.

- [ ] **Step 5: Verify bot code/tests with new package**

Run root `bun run typecheck` and `bun run test` and `bun run build`.
Expected: all existing tests pass; `db.query.*` calls typecheck with Drizzle 1.0 relations; build succeeds. If Node cannot import workspace TS when running `node --watch dist/index.mjs`, minimally bundle `@midubot/db` in `apps/bot/tsdown.config.ts` or adapt dev script; document in final notes. Also run root `bun run db:push -- --dry-run`/dry wiring check if available without connecting to remote DB (do not mutate remote DB).

---

### Task 3: Generate Better-T-Stack `apps/web` + packages (`api`, `auth`, `ui`, `config`) adapted to Midubot

**Files:**
- Create: generated Better-T-Stack output copied from temp scaffold:
  - `apps/web/**` (except BTS `.env`, generated env, Varlock-specific files)
  - `packages/api/**`
  - `packages/auth/**`
  - `packages/ui/**`
  - `packages/config/**`
  - root `tsconfig.json`, `bts.jsonc`
- Create/Modify: `apps/web/package.json`, `apps/web/vite.config.ts`, `apps/web/tsconfig.json`, `apps/web/src/env.server.ts`, `apps/web/src/services.ts`
- Modify: all generated `@testapp/*` references -> `@midubot/*` (including `packages/*` names and aliases)
- Modify: `packages/auth/src/index.ts`, `packages/db` integration, root scripts/turbo tasks

**Interfaces:**
- Consumes: `@midubot/db` `createDb`, `@midubot/db/schema/auth`, `packages/config` tsconfig base.
- Produces:
  - `apps/web/src/env.server.ts`: exports zod-validated `ENV` with `NODE_ENV`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `TURSO_CONNECTION_URL`, `TURSO_AUTH_TOKEN`.
  - `apps/web/src/services.ts`: `export const db = createDb({ url: ENV.TURSO_CONNECTION_URL, authToken: ENV.TURSO_AUTH_TOKEN }); export const auth = createAuth({ BETTER_AUTH_URL: ENV.BETTER_AUTH_URL, BETTER_AUTH_SECRET: ENV.BETTER_AUTH_SECRET }, db);`
  - `packages/auth`: `createAuth(env: AuthConfig, database: Database)` using `drizzleAdapter(database, { provider: "sqlite", schema: authSchema })` from `@better-auth/drizzle-adapter/relations-v2`, `tanstackStartCookies()` last plugin.
  - `packages/api`: oRPC `appRouter` with `healthCheck` and `privateData`, context `{ session, db }`.
  - Root scripts for web: `dev:web`, root `build`/`check-types`/`typecheck` include web/packages; `turbo.json` task scripts match package scripts (`check-types`, `build`, `dev`, `serve`).

- [ ] **Step 1: Scaffold Better-T-Stack in `/tmp/opencode` with exact config**

Run `create-better-t-stack create-json` in temp dir with explicit config from spec (`projectName: "midubot"`, frontend tanstack-start, backend self, runtime none, database sqlite, orm drizzle, dbSetup turso manual, api orpc, auth better-auth, payments none, addons `["turborepo","oxlint","ultracite"]`, addonOptions ultracite linter oxlint, examples none, deploys none, git false, install false, packageManager bun). Inspect generated files and copy the non-Varlock pieces into repo, excluding `apps/web/.env`, `.env.schema`, generated `routeTree.gen.ts`, and BTS root files already owned by repo except `bts.jsonc`/tsconfig.

- [ ] **Step 2: Rename scope and package names**

Replace `@testapp/` with `@midubot/` across generated `apps/web`, `packages/api`, `packages/auth`, `packages/ui`, `packages/config` names/aliases/imports/scripts; keep web package name `web`. Set package names `@midubot/api`, `@midubot/auth`, `@midubot/ui`, `@midubot/config`, `@midubot/db`. Update package dependencies workspace references. Preserve `bts.jsonc` with project name `midubot` and reproducible config; remove Varlock metadata/addon/env fields only if not needed by future `add` command (keep addons list).

- [ ] **Step 3: Remove Varlock and implement zod server env**

Remove `@varlock/vite-integration`, `varlock` deps, `varlockVitePlugin` from `apps/web/vite.config.ts`, `.env.schema` files, `env:generate`/`postinstall` scripts, root `bunfig.toml env=false` (keep existing install config), root `postinstall` script. Implement `apps/web/src/env.server.ts` with zod schema:
- `NODE_ENV`: enum development/production/test default development
- `BETTER_AUTH_SECRET`: string min 32
- `BETTER_AUTH_URL`: url default `http://localhost:3001`
- `TURSO_CONNECTION_URL`: string min 1
- `TURSO_AUTH_TOKEN`: string min 1
Parse at server runtime (`envSchema.parse(process.env)`) and export `ENV`; keep imports server-only (`env.server.ts` is only imported by server code/services). Ensure Vite build in CI without env secrets passes (if build evaluates module, defer parse into `getEnv()`/lazy accessor used by services; verify `bun run build` with env variables unset).

- [ ] **Step 4: Adapt auth/db/web services to shared package**

Update `packages/auth/src/index.ts` and `apps/web/src/services.ts` to use `createDb`/`createAuth` mapping above. Ensure `apps/web/src/utils/orpc.ts`, context, auth route and middleware still compile with renamed packages. Add `check-types`, `build`, `dev`, `serve`, `lint` scripts to packages/web as needed; root scripts `dev:web`, `build`, `typecheck`/`check-types`, `test` delegate via Turbo.

- [ ] **Step 5: Verify web/packages typecheck and build**

Run `bun install` (workspace lockfile), `bun run typecheck`, `bun run build`, and bot `bun run test` (regression).
Expected: all packages compile; `apps/web` build succeeds (verify with no env vars set to confirm CI-safe); Turbo shows `^build` dependency ordering (api/auth/db/ui/config before web); web dev server starts on port 3001 with `bun run dev:web` (start briefly, curl `http://localhost:3001`, stop). Note BTS runtime `none` accepted while Bun executes scripts.

---

### Task 4: Tooling — Ultracite (web/packages), bot legacy oxlint, root checks

**Files:**
- Create: root `oxlint.config.ts`, root `oxfmt.config.ts`
- Modify: root `package.json` devDeps/scripts (`ultracite`, `oxlint`, `oxfmt`, `check`, `fix`, `lint`)
- Modify: `apps/bot/oxlint.config.ts` stays legacy (check ignorePatterns paths adjusted for new location)
- Modify: `apps/web/package.json`, `packages/{api,auth,ui,db}/package.json` add `lint` scripts (`ultracite check`); optional `format` scripts
- Create: root `AGENTS.md` additions? Do not replace existing bot AGENTS instructions; if Ultracite generated AGENTS.md would overwrite repo conventions, skip or append only tooling reference (keep existing AGENTS.md).

**Interfaces:**
- Consumes: generated Ultracite configs from BTS temp (`oxlint.config.ts` extends `ultracite/oxlint/core`, `react`, `tanstack`; `oxfmt.config.ts` spreads `ultracite/oxfmt`).
- Produces: root `bun run check` runs Ultracite check over new code only; root `bun run lint` = `turbo run lint` running bot legacy oxlint + new packages Ultracite; bot lint unchanged.

- [ ] **Step 1: Install Ultracite tooling at root**

Add root devDependencies `ultracite: "8.3.2"`, `oxlint`, `oxfmt` (versions from BTS/Ultracite peers; use workspace catalog or exact pins consistent with repo). Copy BTS-generated `oxlint.config.ts`/`oxfmt.config.ts`; extend ignore patterns with `apps/bot/**` (and existing output dirs). Ensure `oxlint` config does not lint bot or generated routeTree; oxfmt ignores `apps/bot/**`.

- [ ] **Step 2: Wire package lint scripts**

Root `package.json`: `"check": "ultracite check"`, `"fix": "ultracite fix"`, `"lint": "turbo run lint"`. Add `"lint": "ultracite check"` to apps/web, packages/api, packages/auth, packages/ui, packages/db; `apps/bot` keeps `"lint": "oxlint && bun run lint:deprecated"` and local config. Confirm `apps/bot/oxlint.config.ts` ignorePatterns includes `node_modules/**`, `dist/**`, `out/**`, `coverage/**`, `.agents/**` relative to bot (no accidental root config conflict). Run `ultracite fix` only on new packages/web to format generated/adapted files; do not touch `apps/bot` files.

- [ ] **Step 3: Verify lint/check/format**

Run `bun run lint` (bot legacy + web/packages Ultracite), `bun run check`, and `bun run typecheck`/`test`.
Expected: all pass; `git diff --name-only` shows no bot source formatting changes from Ultracite; bot `lint:deprecated` still runs.

---

### Task 5: Deployment, CI, env docs, README, final verification

**Files:**
- Modify: `.env.example` (add `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL=http://localhost:3001`; keep existing vars, note shared Turso vars)
- Modify: `Dockerfile`, `Procfile`, `.github/workflows/ci.yml`, `README.md`
- Modify: `.gitignore` final cleanup, `bts.jsonc` if needed
- Verify: existing docs paths references (`apps/bot/src/...`)

**Interfaces:**
- Consumes: root scripts and workspace manifest paths.
- Produces: Docker build installs all workspaces; container starts `bun run start` (Turbo `midubot#start`); Procfile release `bun run db:push`, worker `bun run start`; CI runs root `lint`, `typecheck`, `test`, `build` via Turbo; README describes monorepo commands/env/structure.

- [ ] **Step 1: Update Dockerfile and Procfile**

Dockerfile: copy root manifests (`package.json`, `bun.lock`, `bunfig.toml`, `turbo.json`) plus each workspace `package.json` (`apps/bot`, `apps/web`, `packages/api`, `packages/auth`, `packages/config`, `packages/db`, `packages/ui`) before `bun install --frozen-lockfile`; copy repo; keep healthcheck; `CMD ["bun", "run", "start"]` (root Turbo -> bot). No Varlock postinstall required.
Procfile: `release: bun run db:push`, `worker: bun run start` (root scripts). Keep docker-compose env_file `.env`.

- [ ] **Step 2: Update CI workflow**

Keep Node 24 + Bun 1.5 setup; `bun install --frozen-lockfile`; run `bun run lint`, `bun run typecheck`, `bun run test`, `bun run build` (root scripts delegate Turbo); keep audit step. Ensure `build` runs without web env secrets (env lazy as Task 3) and `lint` covers both bot legacy and new packages.

- [ ] **Step 3: Update `.env.example` and README**

Add `BETTER_AUTH_SECRET` (min 32 chars example), `BETTER_AUTH_URL=http://localhost:3001`; preserve existing Discord/AI/Turso vars. README: monorepo structure, quick start (`bun install --frozen-lockfile`, copy `.env.example` to `.env`), `bun run db:migrate`, `bun run start` (bot), `bun run dev:web` (web port 3001), `bun run dev` (all), checks commands, shared DB/auth package explanation, Ultracite scope, update `src/features/...` path to `apps/bot/src/features/...`. Ensure docs/plans specs paths remain historical.

- [ ] **Step 4: Final verification sweep**

Run:
- `bun install --frozen-lockfile`
- `bun run lint`, `bun run check`, `bun run typecheck`, `bun run test`, `bun run build`
- `bunx turbo run build` twice to confirm cache hit for `midubot#build` and web build
- `bunx turbo run start --dry=json`, `bunx turbo run db:push --dry=json`
- local migration smoke on temp DB; confirm auth tables + existing tables
- `git status` review for unintended files (no `.env`, generated routeTree, temp DB); remove temp artifacts not meant to commit.
Expected: all commands pass; no unrelated bot code changes beyond db import updates/config move; report skipped runtime checks/risks (e.g., real Discord/Turso connection, Docker build if not run, Node toolchain caveat).
