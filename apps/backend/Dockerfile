# syntax=docker/dockerfile:1

# ---------- base ----------
FROM node:22-alpine AS base
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
WORKDIR /app

# ---------- deps (install completo workspace, cache-friendly) ----------
FROM base AS deps
# copia solo i manifest per massimizzare cache layer
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json ./apps/backend/package.json
COPY packages/contracts/package.json ./packages/contracts/package.json
COPY packages/env/package.json ./packages/env/package.json
COPY packages/ui/package.json ./packages/ui/package.json
COPY packages/eslint-config/package.json ./packages/eslint-config/package.json
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# ---------- build ----------
FROM deps AS build
COPY . .
RUN pnpm --filter backend build
# genera cartella prod autocontenuta (deps reali, no symlink) in /out
RUN pnpm --filter backend deploy --prod /out

# ---------- dev (hot-reload, usa bind-mount a runtime) ----------
FROM base AS dev
ENV NODE_ENV=development
# in dev le deps arrivano dal bind-mount della root; installiamo comunque
# per avere node_modules pronto al primo avvio se il mount è vuoto
COPY --from=deps /app /app
WORKDIR /app/apps/backend
EXPOSE 3004
# dev:docker = nest --watch senza lsof/kill/--env-file (host-specific, rompe in container)
CMD ["pnpm", "dev:docker"]

# ---------- prod ----------
FROM base AS prod
ENV NODE_ENV=production
COPY --from=build /out /app
WORKDIR /app
EXPOSE 3004
CMD ["node", "dist/main"]
