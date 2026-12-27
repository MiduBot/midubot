<p align="center">
  <img src="./public/images/midubot_banner.png" alt="Midubot" width="80%">
</p>

<p align="center">
  <a href="https://bun.sh/"><img src="https://img.shields.io/badge/Bun-000?logo=bun&logoColor=fff&style=for-the-badge" alt="Bun"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=fff&style=for-the-badge" alt="TypeScript"></a>
  <a href="https://discord.js.org/"><img src="https://img.shields.io/badge/discord.js-5865F2?logo=discorddotjs&logoColor=fff&style=for-the-badge" alt="discord.js"></a>
  <a href="https://orm.drizzle.team/"><img src="https://img.shields.io/badge/Drizzle-C5F74F?logo=drizzle&logoColor=000&style=for-the-badge" alt="Drizzle"></a>
  <a href="https://turso.tech/"><img src="https://img.shields.io/badge/Turso-4FF8D2?logo=turso&logoColor=000&style=for-the-badge" alt="Turso"></a>
  <a href="https://turborepo.dev/"><img src="https://img.shields.io/badge/Turborepo-EF4444?logo=turborepo&logoColor=fff&style=for-the-badge" alt="Turborepo"></a>
</p>

Midubot moderates the [midudev](https://midu.dev/) Discord server. It filters spam and attachments, detects duplicate images, and helps moderators review reports. The repository is a Turborepo monorepo with the Discord bot and a TanStack Start dashboard sharing a Drizzle/Turso database package.

## Project structure

```text
apps/
  bot/        Discord bot (Bun, discord.js, tsdown)
  web/        TanStack Start dashboard (oRPC, Better Auth, Intent UI)
packages/
  api/        oRPC router and procedures (@midubot/api)
  auth/       Better Auth configuration (@midubot/auth)
  config/     Shared TypeScript config (@midubot/config)
  db/         Drizzle schema, migrations, Turso client (@midubot/db)
  ui/         Shared Intent UI components and theme (@midubot/ui)
```

The bot and web apps share the same Turso database through `@midubot/db`. Better Auth tables (`user`, `session`, `account`, `verification`) live in the same schema and have their own migration.

## Quick Start

You'll need [Bun](https://bun.sh/) 1.5.0, [Node.js](https://nodejs.org/) 24 for web tooling, a [Turso](https://turso.tech/) database, and a [Discord bot](https://discord.com/developers/applications) with **Message Content Intent** enabled.

```sh
bun install --frozen-lockfile
```

`.env.schema` is the source of truth for environment variables. Create a git-ignored `.env.local` (or set variables in your deployment platform) with `DISCORD_TOKEN`, `TURSO_CONNECTION_URL`, `TURSO_AUTH_TOKEN`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_ADMIN_EMAIL`, and `BETTER_AUTH_ADMIN_PASSWORD` (minimum 8 characters). Validate masked values with `bunx varlock load --agent`; bot, web, auth seed, and database commands load env through Varlock.

```sh
bun run db:migrate
bun run auth:seed
bun run start
```

`bun run auth:seed` creates the initial dashboard admin from `BETTER_AUTH_ADMIN_EMAIL` / `BETTER_AUTH_ADMIN_PASSWORD` (`BETTER_AUTH_ADMIN_NAME` defaults to `Admin`) and is idempotent. Public registration is disabled; only existing users can sign in.

`bun run start` starts the Discord bot. Type `m!help` in Discord to see the available commands.

To run the web dashboard locally on port 3001:

```sh
bun run dev:web
```

Run both apps in development with `bun run dev`.

## AI moderation

With AI moderation enabled, a log channel configured and `m!aimod mode autonomous` active,
Midubot scans the first five eligible messages from each new member per server.
Change `QUARANTINE_MESSAGE_LIMIT` in `apps/bot/src/features/ai-mod/services/quarantine.service.ts` to adjust the limit.
The database stores the capped count and a one-time rollout date. Members who joined before
the migration (or the first startup after `db:push`) skip automatic scans.
Mentions of a configured moderation role still trigger the report workflow at any count.

AI moderation alerts mention the users and roles configured with `m!notify add`.
If that list is empty, the bot mentions the roles registered with `m!modrole add`.
Make sure the bot can send embeds in the log channel and mention those roles.

## Development

All root scripts delegate to Turborepo:

```sh
bun run lint
bun run check
bun run typecheck
bun run test
bun run build
```

Useful targeted scripts:

```sh
bun run dev:bot
bun run dev:web
bun run db:generate
bun run db:push
bun run db:migrate
bun run db:studio
bun run auth:seed
bun run ai:eval
```

Ultracite (oxlint + oxfmt) applies to `apps/web` and new `packages/*`; `apps/bot` keeps its existing oxlint configuration (`lint` and deprecated API checks). Use `bun run fix` to apply Ultracite fixes to new code.

## Contributing

Built by [Hyuuh](https://github.com/Hyuuh) and [pheralb](https://github.com/pheralb).

<a href="https://github.com/MiduBot/midubot/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=MiduBot/midubot" />
</a>
