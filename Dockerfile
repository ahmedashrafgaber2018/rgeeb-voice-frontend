# Dokploy / production container for rgeeb-voice-frontend (Next.js 15 standalone)
FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

FROM base AS deps
WORKDIR /app
# Pass NPM_TOKEN as a build arg in Dokploy so pnpm can pull private @ahmedashrafgaber2018/ui (@rgeeb/ui) from GitHub Packages.
ARG NPM_TOKEN
COPY package.json pnpm-lock.yaml .npmrc ./
RUN if [ -n "$NPM_TOKEN" ]; then echo "//npm.pkg.github.com/:_authToken=${NPM_TOKEN}" >> .npmrc; fi \
  && pnpm install --frozen-lockfile \
  && sed -i '/_authToken/d' .npmrc

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ARG NEXT_PUBLIC_API_URL=https://voice-api.rgeeb.com
ARG NEXT_PUBLIC_APP_URL=https://voice.rgeeb.com
ARG NEXT_PUBLIC_HUB_URL=https://hub.rgeeb.com
ARG NEXT_PUBLIC_PUSHER_KEY
ARG NEXT_PUBLIC_PUSHER_HOST
ARG NEXT_PUBLIC_PUSHER_PORT=443
ARG NEXT_PUBLIC_PUSHER_CLUSTER=mt1
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
