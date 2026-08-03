# syntax=docker/dockerfile:1

# ---------- base ----------
FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /app

# ---------- deps ----------
FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/app/package.json ./apps/app/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/env/package.json ./packages/env/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/eslint-config/package.json ./packages/eslint-config/package.json
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# ---------- build ----------
FROM deps AS build
COPY . .
RUN pnpm --filter app build

# ---------- dev (Vite HMR, usa bind-mount a runtime) ----------
FROM base AS dev
ENV NODE_ENV=development
COPY --from=deps /app /app
WORKDIR /app/apps/app
EXPOSE 3000
CMD ["pnpm", "dev"]

# ---------- prod (Nitro server output) ----------
FROM base AS prod
ENV NODE_ENV=production
# .output è autocontenuto: contiene già le deps server bundle di Nitro
COPY --from=build /app/apps/app/.output /app/.output
WORKDIR /app
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
