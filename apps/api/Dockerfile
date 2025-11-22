# === HopeDAO API ===
# Multi-stage build for production (built from monorepo root)

FROM oven/bun:1-alpine AS base
WORKDIR /app

# Stage 1: Install dependencies
FROM base AS deps
COPY package.json bun.lock* ./
COPY apps/api/package.json ./apps/api/package.json
COPY packages/tsconfig/package.json ./packages/tsconfig/package.json
# Install dependencies — cannot use --frozen-lockfile in partial monorepo context
RUN cd apps/api && bun install

# Stage 2: Build
FROM base AS build
COPY package.json bun.lock* ./
COPY packages/tsconfig ./packages/tsconfig
COPY apps/api ./apps/api
RUN cd apps/api && bun install

# Stage 3: Production
FROM base AS production
ENV NODE_ENV=production
WORKDIR /app/apps/api

# Copy production dependencies and source
COPY --from=deps /app/apps/api/node_modules ./node_modules
COPY --from=build /app/apps/api/src ./src
COPY --from=build /app/apps/api/drizzle ./drizzle
COPY --from=build /app/apps/api/package.json ./
COPY --from=build /app/apps/api/drizzle.config.ts ./

# Non-root user for security
RUN addgroup -g 1001 -S hopedao && \
    adduser -S hopedao -u 1001 -G hopedao
USER hopedao

EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://localhost:3001/api/health/live || exit 1

CMD ["bun", "run", "src/index.ts"]
