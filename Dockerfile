# ── Stage 1: Dependencies ──────────────────────────────────────────────────────
FROM node:22-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# ── Stage 2: Builder ───────────────────────────────────────────────────────────
FROM node:20-alpine AS builder
RUN corepack enable && corepack prepare pnpm@latest --activate
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time placeholders — Next.js evaluates route modules during `pnpm build`
# and needs these to be non-empty strings. Real values are injected at runtime
# via docker-compose `environment:`.
ARG POSTGRES_URL=postgresql://postgres:placeholder@localhost:5432/placeholder
#ARG STRIPE_SECRET_KEY=sk_test_placeholder
#ARG STRIPE_WEBHOOK_SECRET=whsec_placeholder
#ARG AUTH_SECRET=placeholder_auth_secret_for_build

ENV POSTGRES_URL=$POSTGRES_URL
#ENV STRIPE_SECRET_KEY=$STRIPE_SECRET_KEY
#ENV STRIPE_WEBHOOK_SECRET=$STRIPE_WEBHOOK_SECRET
#ENV AUTH_SECRET=$AUTH_SECRET
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

RUN pnpm build


# ── Stage 3: Runtime ───────────────────────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

RUN addgroup --system --gid 1001 nodejs
RUN adduser  --system --uid 1001 nextjs

# Copy the standalone output and static assets
COPY --from=builder /app/public                      ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static     ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
