# ─────────────────────────────────────────────────────────────
# Zyvan Worker — Production Dockerfile
# Multi-stage pnpm build for asynchronous webhook delivery worker.
# ─────────────────────────────────────────────────────────────

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
WORKDIR /app

FROM base AS builder
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json tsconfig.base.json ./
COPY packages/ ./packages/
COPY apps/worker/ ./apps/worker/

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @zyvan/db generate
RUN pnpm --filter @zyvan/worker... build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache dumb-init && \
    addgroup -g 1001 -S nodejs && adduser -S zyvan -u 1001

COPY --from=builder /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/worker/dist ./apps/worker/dist
COPY --from=builder /app/apps/worker/package.json ./apps/worker/package.json
COPY --from=builder /app/apps/worker/node_modules ./apps/worker/node_modules

USER zyvan

ENTRYPOINT ["/usr/bin/dumb-init", "--"]
CMD ["node", "apps/worker/dist/worker.js"]
