FROM node:20-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

FROM base AS deps
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY apps/bot/package.json apps/bot/
COPY apps/server/package.json apps/server/
COPY apps/web-ui/package.json apps/web-ui/
COPY apps/telemetry/package.json apps/telemetry/
RUN pnpm install --frozen-lockfile --filter @whisper/bot...

FROM base AS build
COPY . .
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/bot/node_modules ./apps/bot/node_modules
RUN pnpm --filter @whisper/bot build

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=build /app/apps/bot/build ./apps/bot/build
COPY --from=build /app/apps/bot/package.json ./apps/bot/package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/bot/node_modules ./apps/bot/node_modules
WORKDIR /app/apps/bot
CMD ["pnpm", "start"]
