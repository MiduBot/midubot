# Midubot monorepo: Turborepo + Better-T-Stack web

## Intent

Turn Midubot into a Bun workspaces monorepo orchestrated by Turborepo, extract
the shared database layer into a package, move the existing Discord bot into
its own app, and add a new TanStack Start dashboard app generated with the
Better-T-Stack stack. The bot and the future dashboard share the same Turso
database and Better Auth tables.

## Requested stack (confirmed with the user)

- Monorepo: Bun workspaces, `apps/*` and `packages/*`, Turborepo.
- `apps/bot`: existing Discord bot, moved with behavior unchanged.
- `apps/web`: TanStack Start (React, Vite) with its own server routes as the
  backend (Better-T-Stack `backend: self`), Tailwind + shadcn/ui via
  `packages/ui`, oRPC API, Better Auth, no payments.
- Shared database: `packages/db`, containing the existing Drizzle/Turso schema,
  migrations, client factory, plus the Better Auth schema.
- New code lint/format: oxlint + oxfmt through Ultracite. Scope is `apps/web`
  and new `packages/*`; `apps/bot` keeps its existing oxlint configuration.
- Bun is the package manager and bot runtime. Better-T-Stack does not allow
  `backend: self` with `runtime: bun`; it requires `runtime: none` because the
  fullstack server is embedded in TanStack Start. Bun still runs root scripts,
  bot, DB tools, and web scripts.

## Better-T-Stack analysis

Scaffolded and inspected in `/tmp` with:
`frontend: tanstack-start`, `backend: self`, `runtime: none`, `database: sqlite`,
`orm: drizzle`, `dbSetup: turso` (manual), `api: orpc`, `auth: better-auth`,
`payments: none`, `addons: turborepo, oxlint, ultracite`,
`examples: none`, deploys `none`, package manager `bun`.

Observed generated shape:

- `apps/web`: TanStack Start routes, oRPC RPC/OpenAPI route, Better Auth route
  and login/dashboard placeholders, TanStack Form/Query clients.
- `packages/config`: shared `tsconfig.base.json`.
- `packages/ui`: Tailwind v4 + shadcn primitives.
- `packages/api`: oRPC procedures/router (`healthCheck`, `privateData`).
- `packages/auth`: `createAuth(env, database)` using Better Auth + Drizzle
  SQLite adapter and `tanstackStartCookies()`.
- `packages/db`: `createDb`, Drizzle 1.0 RC relations, `auth.ts` schema with
  `user`, `session`, `account`, `verification` tables and `defineRelationsPart`.
- Root: Bun workspace catalog, Turborepo config, Ultracite-generated
  `oxlint.config.ts` / `oxfmt.config.ts`, `bts.jsonc`.

Deviations for this repo (agreed or technical calls):

- Better-T-Stack uses Varlock for env. We replace that generated env layer with
  the repository's existing Bun `.env` + zod pattern, keeping root `.env` and
  `TURSO_CONNECTION_URL` / `TURSO_AUTH_TOKEN` names. This avoids a second
  Node-only env toolchain and keeps Docker/Coolify deployment behavior.
- Better-T-Stack pins Drizzle ORM/Kit `1.0.0-rc.6` and uses `defineRelations`.
  The existing bot's relational queries (`db.query.*`) work with Drizzle 1.0
  when the client receives `defineRelations(schema)`. Existing migrations were
  checked with drizzle-kit 1.0 RC `generate`/`migrate` successfully. Adopt
  Drizzle 1.0 RC across the workspace and keep all existing migrations.
- Ultracite over the existing bot produces ~1731 lint errors and reformats
  ~261 files. Per user decision, Ultracite applies to new web/packages only;
  the bot keeps its existing oxlint config and `lint:deprecated` check.

## Repository target layout

```text
.
├── apps/
│   ├── bot/                 # moved current bot (src, tests, scripts, configs)
│   │   ├── package.json     # name midubot, version 3.13.0
│   │   ├── bunfig.toml      # bun test preload
│   │   ├── oxlint.config.ts # existing bot config
│   │   ├── tsconfig.json
│   │   ├── tests/tsconfig.json
│   │   └── tsdown.config.ts
│   └── web/                 # Better-T-Stack TanStack Start app
├── packages/
│   ├── api/                 # @midubot/api (oRPC)
│   ├── auth/                # @midubot/auth (Better Auth)
│   ├── config/              # @midubot/config (tsconfig base)
│   ├── db/                  # @midubot/db (schema, migrations, client)
│   └── ui/                  # @midubot/ui (shadcn/Tailwind)
├── docs/                    # existing docs + this design
├── .github/workflows/ci.yml
├── Dockerfile
├── Procfile
├── package.json
├── turbo.json
├── bunfig.toml
├── bts.jsonc
├── oxlint.config.ts         # Ultracite config for new code
├── oxfmt.config.ts          # Ultracite config for new code
├── tsconfig.json
├── .env.example
└── README.md
```

## Design

### Root workspace, scripts, Turborepo

- Root `package.json` is private with Bun `workspaces` (`apps/*`, `packages/*`)
  and the BTS Bun catalog for shared dependency versions. Project name
  `midubot-monorepo`; bot package stays `midubot` so `m!version` displays the
  same name/version.
- Root scripts delegate to Turbo (valid in a multi-package workspace):
  `build`, `dev`, `dev:bot`, `dev:web`, `start`, `test`, `lint`,
  `typecheck`/`check-types` (alias), `db:push`, `db:generate`, `db:migrate`,
  `db:studio`, `ai:eval`, `check`, `fix`.
- Turbo tasks: cacheable `build` (outputs `dist/**`) and checks
  (`lint`, `check-types`, `test`); persistent/uncached `dev`, `start`, `serve`,
  `db:studio`; uncached `db:push`/`db:generate`/`db:migrate`/`ai:eval`.
  `build` depends on `^build`; `check-types`/`lint` depend on package graph.
  `start` stays without `dependsOn: ["build"]` because bot runs from source.
- Environment: keep root `.env` workflow. `turbo.json` `globalEnv` includes
  existing bot vars (`DISCORD_*`, `TURSO_*`, `AI_*`, `NODE_ENV`, `LOG_LEVEL`,
  `HEALTH_PORT`, `JOB_CHANNEL_ID`, `SUPERDEV`) and web vars
  (`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`). Runtime tasks (`dev`, `start`,
  `ai:eval`, `db:*`) allow passthrough env as needed. `globalDependencies`
  tracks root/app `.env*` files.
- Root `oxlint.config.ts`/`oxfmt.config.ts` come from Ultracite (`core` +
  `react` + `tanstack` for oxlint), extending ignore patterns with
  `apps/bot/**`. Root `check`/`fix` run Ultracite; bot package `lint` runs its
  legacy oxlint config and deprecated check. New packages expose `lint` scripts
  that use Ultracite so `turbo run lint` covers both.
- Root `bunfig.toml` keeps `[install] auto = "fallback"`; test preload moves to
  `apps/bot/bunfig.toml`. Root `bts.jsonc` records the chosen Better-T-Stack
  config for future `add` usage.

### apps/bot

- Move `src/`, `tests/`, `scripts/ai-chat-eval.ts`, `tsdown.config.ts`,
  `oxlint.config.ts`, `tsconfig.json`, `tests/tsconfig.json` into `apps/bot/`.
- Keep existing dependencies/scripts (including `build`, `build:dev`, `dev`,
  `start`, `test`, `ai:eval`, legacy `lint`/`lint:deprecated`, `typecheck`
  renamed/aliased to `check-types` for Turbo). Keep exact pinned versions where
  compatible with the workspace catalog; align Drizzle ORM to the shared 1.0 RC
  version.
- Move `src/db/connection.ts` to an app-local adapter that calls
  `createDb({ url: env.TURSO_CONNECTION_URL, authToken: env.TURSO_AUTH_TOKEN })`
  from `@midubot/db`. Keep the path `@/db/connection` so the 55 test mocks keep
  working.
- Update bot imports of `@/db/schema` to `@midubot/db/schema`; schema tables now
  live in `packages/db`. Delete the moved `src/db/schema` files from the bot.
- Preserve `@/* -> apps/bot/src/*` alias, version command (`cwd` is the bot
  package under Turbo), and test setup/preload behavior.
- Verify build/dev compatibility: tsdown unbundled output must still resolve
  `@midubot/db` when running dist (adjust bundling/dev script minimally if
  Node cannot import workspace TS exports).

### packages/db

- Package name `@midubot/db`, exports `.` and `./schema` (plus `./*` for
  generated BTS-style imports). Source TS exports for Bun/Vite (no separate JS
  build); `tsc -b` emits declarations for `check-types`/build.
- Move existing schema files to `packages/db/src/schema/*` and export them all
  from `schema/index.ts`, plus generated Better Auth `schema/auth.ts` (no table
  name collisions: `user`, `session`, `account`, `verification` are new).
- `DatabaseConfig = { url: string; authToken: string }`; `createDb(config)`
  creates the libsql client and returns `drizzle({ client, relations })` with
  `relations = defineRelations(schema) + schema.authRelations`.
- Move existing root `drizzle/` migrations + `meta/` into
  `packages/db/src/migrations/`; `drizzle.config.ts` uses schema
  `./src/schema/index.ts`, out `./src/migrations`, dialect `turso`, credentials
  from `TURSO_CONNECTION_URL` / `TURSO_AUTH_TOKEN` (`dotenv/config` fallback for
  direct runs). Generate one new migration for the Better Auth tables; do not
  alter existing migrations.
- Scripts: `db:generate`, `db:migrate`, `db:push`, `db:studio`,
  `check-types`, `lint` (Ultracite).

### apps/web and packages/{api,auth,ui,config}

- Generate from Better-T-Stack 3.49.7 in a temp directory and copy the
  generated web/api/auth/ui/config files, renaming `@testapp/*` to
  `@midubot/*`; web package `name: "web"`.
- Keep TanStack Start + Vite SSR, oRPC (`/api/rpc`, `RPCLink`, TanStack Query
  utils, OpenAPI reference plugin), Better Auth (`/api/auth/$`,
  `tanstackStartCookies`, login/sign-up/dashboard placeholders), shadcn UI,
  Tailwind v4, and the generated package configs.
- `apps/web/vite.config.ts`: remove Varlock plugin; keep port 3001, TanStack
  Start, React, Tailwind, tsconfig paths.
- Replace Varlock-generated env access with `apps/web/src/env.server.ts`
  exporting a zod-validated `ENV` object (`NODE_ENV`, `BETTER_AUTH_SECRET`,
  `BETTER_AUTH_URL`, `TURSO_CONNECTION_URL`, `TURSO_AUTH_TOKEN`).
  `services.ts` calls `createDb` and `createAuth` with mapped config.
- `packages/auth`: Better Auth `createAuth(env, database)` using
  `@better-auth/drizzle-adapter/relations-v2` and `provider: "sqlite"` (matches
  Drizzle 1.0 RC), TanStack Start cookies plugin last.
- `packages/api`: keep generated oRPC context/router (`healthCheck`,
  `privateData` working); rename package scope.
- Remove Varlock deps/scripts/postinstall/`.env.schema` files and Varlock
  references; root `.env.example` adds `BETTER_AUTH_SECRET` and
  `BETTER_AUTH_URL=http://localhost:3001` while keeping existing variables.
- Keep `bts.jsonc` metadata, with reproducible config adjusted.

### Tooling, CI, Docker, docs

- Add Ultracite dependencies (`ultracite`, `oxlint`, `oxfmt`) at root; new
  packages lint via Ultracite while bot uses legacy oxlint. `.gitignore` adds
  `.turbo`, generated `apps/web/src/routeTree.gen.ts`, local DB files, keeping
  existing ignores.
- CI keeps Node 24 + Bun 1.5 setup and `bun install --frozen-lockfile`, then
  runs root lint/typecheck/test/build scripts (now delegating to Turbo). Build
  both apps; verify web build does not require runtime secrets at build time.
- Dockerfile copies all workspace `package.json` files before
  `bun install --frozen-lockfile`, then the repo, and starts via root
  `bun run start` (Turbo -> bot). Procfile keeps release/worker commands via
  root scripts (`bun run db:push`, `bun run start`). Compose env file remains
  root `.env`.
- README documents monorepo structure, root commands, web port 3001, env vars,
  auth migration, and Ultracite scope; existing bot AI moderation paths updated
  to `apps/bot/src/...`.

## Non-goals

- Building the actual image/data analytics dashboard UI or oRPC procedures for
  it (only the default BTS scaffold).
- Better Auth production admin/role model beyond default email/password.
- Web/server deployment setup (`webDeploy`/`serverDeploy: none`), Remote Cache,
  and migrating bot source style to Ultracite.
- Adding another app such as native/desktop or payments.

## Verification

- `bun install --frozen-lockfile` succeeds; workspace packages resolve.
- `bun run lint`: bot legacy oxlint + deprecated check; web/packages Ultracite
  check pass.
- `bun run typecheck` (Turbo `check-types`) passes for bot, db, auth, api, ui,
  web.
- `bun run test` passes all existing bot tests (mocks against
  `@/db/connection` unchanged).
- `bun run build` builds bot (`apps/bot/dist`) and web (`apps/web/dist`), with
  Turbo cache hits on second run for cacheable tasks.
- `drizzle-kit generate` produces no drift beyond the new auth migration;
  `drizzle-kit migrate` applies all existing + new migrations against a
  temporary local SQLite/libsql database.
- Verify bot `db:*`/`start` task wiring with Turbo dry-run; Dockerfile and
  Procfile commands point to valid root scripts.
- `git status` contains only intended migration, tooling, and scaffold changes.
