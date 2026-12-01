# ─────────────────────────────────────────────────────────────
# Zyvan Docs — Production Dockerfile
# Next.js Developer Documentation Portal.
# ─────────────────────────────────────────────────────────────

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.13.1 --activate
WORKDIR /app

FROM base AS builder
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.json tsconfig.base.json ./
COPY packages/ ./packages/
COPY apps/docs/ ./apps/docs/

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @zyvan/docs... build

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
ENV HOSTNAME="0.0.0.0"

RUN addgroup -g 1001 -S nodejs && adduser -S nextjs -u 1001

COPY --from=builder /app/package.json /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/docs/content ./apps/docs/content
COPY --from=builder --chown=nextjs:nodejs /app/apps/docs/.next ./apps/docs/.next
COPY --from=builder /app/apps/docs/package.json ./apps/docs/package.json
COPY --from=builder /app/apps/docs/node_modules ./apps/docs/node_modules

USER nextjs
EXPOSE 3001

CMD ["pnpm", "--filter", "@zyvan/docs", "start"]
