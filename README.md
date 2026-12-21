<p align="center">
  <img src="./public/images/midubot_banner.png" alt="Midubot" width="80%">
</p>

<p align="center">
  <a href="https://bun.sh/"><img src="https://img.shields.io/badge/Bun-000?logo=bun&logoColor=fff&style=for-the-badge" alt="Bun"></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=fff&style=for-the-badge" alt="TypeScript"></a>
  <a href="https://discord.js.org/"><img src="https://img.shields.io/badge/discord.js-5865F2?logo=discorddotjs&logoColor=fff&style=for-the-badge" alt="discord.js"></a>
  <a href="https://orm.drizzle.team/"><img src="https://img.shields.io/badge/Drizzle-C5F74F?logo=drizzle&logoColor=000&style=for-the-badge" alt="Drizzle"></a>
  <a href="https://turso.tech/"><img src="https://img.shields.io/badge/Turso-4FF8D2?logo=turso&logoColor=000&style=for-the-badge" alt="Turso"></a>
</p>

Midubot moderates the [midudev](https://midu.dev/) Discord server. It filters spam and attachments, detects duplicate images, and helps moderators review reports.

## Quick Start

You'll need [Bun](https://bun.sh/) 1.5.0, a [Turso](https://turso.tech/) database, and a [Discord bot](https://discord.com/developers/applications) with **Message Content Intent** enabled.

```sh
bun install --frozen-lockfile
cp .env.example .env
```

Set `DISCORD_TOKEN`, `TURSO_CONNECTION_URL`, and `TURSO_AUTH_TOKEN` in `.env`.

```sh
bun run db:migrate
bun run start
```

Type `m!help` in Discord to see the available commands.

## AI moderation

With AI moderation enabled, a log channel configured and `m!aimod mode autonomous` active,
Midubot scans the first five eligible messages from each new member per server.
Change `QUARANTINE_MESSAGE_LIMIT` in `src/features/ai-mod/services/quarantine.service.ts` to adjust the limit.
The database stores the capped count and a one-time rollout date. Members who joined before
the migration (or the first startup after `db:push`) skip automatic scans.
Mentions of a configured moderation role still trigger the report workflow at any count.

AI moderation alerts mention the users and roles configured with `m!notify add`.
If that list is empty, the bot mentions the roles registered with `m!modrole add`.
Make sure the bot can send embeds in the log channel and mention those roles.

## Development

```sh
bun run lint
bun run typecheck
bun run test
bun run build
```

## Contributing

Built by [Hyuuh](https://github.com/Hyuuh) and [pheralb](https://github.com/pheralb).

<a href="https://github.com/MiduBot/midubot/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=MiduBot/midubot" />
</a>
