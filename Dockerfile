FROM oven/bun:1.5.0-slim

WORKDIR /app

COPY package.json bun.lock bunfig.toml turbo.json ./
COPY apps/bot/package.json apps/bot/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/api/package.json packages/api/package.json
COPY packages/auth/package.json packages/auth/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/ui/package.json packages/ui/package.json
RUN bun install --frozen-lockfile

COPY . .

EXPOSE 3000

# Ready only after Discord clientReady (GET /health → 200).
HEALTHCHECK --interval=5s --timeout=3s --start-period=45s --retries=5 \
  CMD bun -e "const p=process.env.HEALTH_PORT||'3000';fetch('http://127.0.0.1:'+p+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["bun", "run", "start"]
