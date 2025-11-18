# === HopeDAO Web (Next.js) ===
# Multi-stage build for production (built from monorepo root)
# Uses oven/bun for fast installs, node:20-alpine for the production runner

# Stage 1: Install dependencies (using bun for speed)
FROM oven/bun:1-alpine AS deps
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY package.json bun.lock* ./
COPY apps/web/package.json ./apps/web/package.json
COPY packages/tsconfig/package.json ./packages/tsconfig/package.json
# Cannot use --frozen-lockfile in partial monorepo context
RUN cd apps/web && bun install

# Stage 2: Build the Next.js application
FROM oven/bun:1-alpine AS build
WORKDIR /app
RUN apk add --no-cache libc6-compat nodejs

COPY package.json bun.lock* ./
COPY packages/tsconfig ./packages/tsconfig
COPY apps/web ./apps/web
RUN cd apps/web && bun install

# Set Next.js telemetry to disabled
ENV NEXT_TELEMETRY_DISABLED=1

# Build arguments for public env vars (injected at build time)
ARG NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL
ARG NEXT_PUBLIC_BASE_RPC_URL
ARG NEXT_PUBLIC_HOPE_TOKEN_ADDRESS
ARG NEXT_PUBLIC_CAMPAIGN_FACTORY_ADDRESS
ARG NEXT_PUBLIC_TREASURY_ADDRESS
ARG NEXT_PUBLIC_GOVERNOR_ADDRESS
ARG NEXT_PUBLIC_TIMELOCK_ADDRESS
ARG NEXT_PUBLIC_DONATION_RECEIPT_ADDRESS
ARG NEXT_PUBLIC_VERIFIER_REGISTRY_ADDRESS
ARG NEXT_PUBLIC_ACCOUNT_FACTORY_ADDRESS
ARG NEXT_PUBLIC_PAYMASTER_ADDRESS

RUN cd apps/web && bunx next build

# Stage 3: Production runner (Node.js for serving Next.js standalone)
FROM node:20-alpine AS production
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

# Next.js standalone in monorepo places output at:
#   .next/standalone/          — the full monorepo structure with only needed files
#   .next/standalone/apps/web/ — where server.js lives
# Copy the entire standalone tree to preserve module resolution
COPY --from=build /app/apps/web/.next/standalone ./
# Copy static assets into the correct location within the standalone tree
COPY --from=build /app/apps/web/.next/static ./apps/web/.next/static
# Copy public assets (may be empty)
COPY --from=build /app/apps/web/public ./apps/web/public

# Non-root user for security
RUN addgroup -g 1001 -S hopedao && \
    adduser -S hopedao -u 1001 -G hopedao
USER hopedao

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD wget -qO- http://localhost:3000/ || exit 1

# server.js is at apps/web/server.js in the monorepo standalone output
CMD ["node", "apps/web/server.js"]
