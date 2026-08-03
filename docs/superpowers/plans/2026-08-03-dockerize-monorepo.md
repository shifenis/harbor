# Dockerizzazione Monorepo Harbor — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dockerizzare `apps/app` (TanStack Start) e `apps/backend` (NestJS) con hot-reload in dev e immagini multi-stage in prod, dietro Traefik, con Postgres + Valkey, mantenendo i `packages/*` condivisi via pnpm workspace.

**Architecture:** Traefik come unico entrypoint (`:80`) instrada `/` → app TanStack Start (`:3000`) e `/api` + `/auth` + `/docs` → backend NestJS (`:3004`). Postgres e Valkey come servizi stateful con volumi. Dev usa bind-mount del codice + hot-reload; prod usa immagini multi-stage buildate con `pnpm deploy --filter` per isolare le dipendenze di ogni app includendo i `packages/*` workspace. Nessuna riscrittura applicativa: solo infrastruttura Docker.

**Tech Stack:** Docker + Docker Compose, Traefik 3.x, pnpm 11 workspace, Turbo, NestJS 11, TanStack Start (Vite 8), Postgres 17, Valkey 8, Node 22 alpine.

---

## Note architetturali (leggere prima di iniziare)

**Stato attuale già presente (NON toccare):**
- Monorepo Turbo + pnpm workspace (`pnpm-workspace.yaml`: `apps/*`, `packages/*`)
- Packages condivisi: `@repo/contracts`, `@repo/env`, `@repo/ui`, `@repo/eslint-config`
- `apps/app` = TanStack Start, dev su `:3000` (`vite dev --port 3000`)
- `apps/backend` = NestJS 11, gira su `:3004` (env `PORT`, vite proxy e dev-script puntano a 3004)
- `apps/backend/docker-compose.yml` = SOLO Postgres per dev (verrà sostituito dal compose root)

**Decisioni prese:**
- Backend resta **NestJS** (no riscrittura Fastify) — si dockerizza soltanto
- Infra: **Traefik + Valkey** (NO Elasticsearch/Kibana)
- `apps/web` (stub vuoto) — **tenere** com'è, non dockerizzare (nessun package.json, non è ancora un'app)
- Scope: **Dev + Prod**

**Porte canoniche (usare esattamente queste):**
- Traefik: `80` (web), `8080` (dashboard)
- app (TanStack Start): `3000`
- backend (NestJS): `3004`
- Postgres: `5432`
- Valkey: `6379`

**Variabili env backend (da `packages/env/server.ts`):** `PORT`, `NODE_ENV`, `DATABASE_URL`, `DATABASE_SSL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`.
**Variabili env frontend (da `packages/env/client.ts`):** `CLIENT_SERVER_URL`.

**Perché `pnpm deploy` e non `COPY node_modules`:** in un workspace pnpm le dipendenze sono hoisted alla root con symlink. Copiare `node_modules` di una app in un'immagine rompe i symlink. `pnpm deploy --filter=<app> --prod /out` produce una cartella autocontenuta con dipendenze reali (no symlink) → immagine corretta e piccola.

---

## File Structure

File creati/modificati in questo piano:

- Create: `.dockerignore` — esclude `node_modules`, build output, `.env` dai build context
- Create: `docker-compose.yml` — orchestrazione dev (bind-mount + hot-reload)
- Create: `docker-compose.prod.yml` — orchestrazione prod (immagini buildate, no mount)
- Create: `apps/backend/Dockerfile` — multi-stage: base → deps → build → dev / prod
- Create: `apps/app/Dockerfile` — multi-stage: base → deps → build → dev / prod
- Create: `infra/traefik/traefik.dev.yml` — static config Traefik dev (entrypoints, provider docker)
- Create: `.env.docker.example` — template variabili compose (committato, senza segreti reali)
- Modify: `apps/app/vite.config.ts` — permettere HMR e host binding dentro container
- Modify: `.gitignore` — ignorare `.env.docker`
- Delete: `apps/backend/docker-compose.yml` — sostituito dal compose root
- Create: `docs/DOCKER.md` — guida uso dev + deploy prod

---

## Task 1: `.dockerignore` e scheletro env

**Files:**
- Create: `/Users/denis.ceka/Documents/projects/harbor/.dockerignore`
- Create: `/Users/denis.ceka/Documents/projects/harbor/.env.docker.example`
- Modify: `/Users/denis.ceka/Documents/projects/harbor/.gitignore`

- [ ] **Step 1: Creare `.dockerignore` alla root**

File `/Users/denis.ceka/Documents/projects/harbor/.dockerignore`:

```
# deps
**/node_modules
.pnpm-store

# build outputs
**/dist
**/.next
**/.output
**/.nitro
**/.tanstack
**/build
**/out

# turbo / caches
.turbo
**/.turbo
**/coverage

# env & secrets
**/.env
**/.env.*
!**/.env.example
.env.docker

# vcs / editor
.git
.vscode
**/.DS_Store

# docs / plans
docs/superpowers
```

- [ ] **Step 2: Creare `.env.docker.example` alla root**

File `/Users/denis.ceka/Documents/projects/harbor/.env.docker.example`:

```bash
# ==== Postgres ====
POSTGRES_DB=harbor
POSTGRES_USER=harbor
POSTGRES_PASSWORD=harbor_dev_password

# ==== Backend (NestJS) ====
PORT=3004
NODE_ENV=development
# host "postgres" = nome servizio compose, NON localhost
DATABASE_URL=postgresql://harbor:harbor_dev_password@postgres:5432/harbor
DATABASE_SSL=false
# In dev tutto passa da Traefik su :80
BETTER_AUTH_URL=http://localhost/api
# generare con: openssl rand -base64 32
BETTER_AUTH_SECRET=change_me_dev_secret

# ==== Valkey ====
VALKEY_URL=redis://valkey:6379

# ==== Frontend (TanStack Start) ====
# in dev il browser chiama Traefik su :80
CLIENT_SERVER_URL=http://localhost
```

- [ ] **Step 3: Aggiungere `.env.docker` a `.gitignore`**

Nel file `/Users/denis.ceka/Documents/projects/harbor/.gitignore`, sotto la sezione `# Local env files`, aggiungere la riga:

```
.env.docker
```

- [ ] **Step 4: Verificare che `.env.docker.example` sia tracciabile e `.env.docker` no**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && cp .env.docker.example .env.docker && git status --porcelain .env.docker .env.docker.example
```
Expected: viene mostrato `?? .env.docker.example` (untracked, ok) e **nessuna** riga per `.env.docker` (ignorato correttamente).

- [ ] **Step 5: Commit**

```bash
cd /Users/denis.ceka/Documents/projects/harbor
git add .dockerignore .env.docker.example .gitignore
git commit -m "chore(docker): add dockerignore and env template"
```

---

## Task 2: Dockerfile backend (NestJS) multi-stage

**Files:**
- Create: `/Users/denis.ceka/Documents/projects/harbor/apps/backend/Dockerfile`

Contesto: build va lanciata **dalla root del monorepo** (context = root) perché il backend dipende da `packages/*`. Il Dockerfile usa `pnpm deploy` per isolare le deps prod.

- [ ] **Step 1: Creare il Dockerfile backend**

File `/Users/denis.ceka/Documents/projects/harbor/apps/backend/Dockerfile`:

```dockerfile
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
CMD ["pnpm", "dev"]

# ---------- prod ----------
FROM base AS prod
ENV NODE_ENV=production
COPY --from=build /out /app
WORKDIR /app
EXPOSE 3004
CMD ["node", "dist/main"]
```

- [ ] **Step 2: Verificare build dello stage prod**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && docker build -f apps/backend/Dockerfile --target prod -t harbor-backend:test .
```
Expected: build completa senza errori, ultimo output `naming to docker.io/library/harbor-backend:test`. (Se `pnpm --filter backend build` fallisce per env mancanti a build-time, è atteso solo se il build importa env runtime — vedi Task 7 troubleshooting.)

- [ ] **Step 3: Verificare che l'immagine prod contenga `dist/main.js`**

Run:
```bash
docker run --rm --entrypoint sh harbor-backend:test -c "ls dist/main.js && node -e 'console.log(\"ok\")'"
```
Expected: stampa `dist/main.js` e `ok`.

- [ ] **Step 4: Commit**

```bash
cd /Users/denis.ceka/Documents/projects/harbor
git add apps/backend/Dockerfile
git commit -m "feat(docker): add multi-stage Dockerfile for backend"
```

---

## Task 3: Dockerfile app (TanStack Start) multi-stage

**Files:**
- Create: `/Users/denis.ceka/Documents/projects/harbor/apps/app/Dockerfile`
- Modify: `/Users/denis.ceka/Documents/projects/harbor/apps/app/vite.config.ts`

Contesto: TanStack Start con Nitro produce output in `.output/` (server) all'`vite build`. Server prod = `node .output/server/index.mjs`. In dev serve HMR con host binding.

- [ ] **Step 1: Abilitare host binding + HMR nel container in `vite.config.ts`**

Nel file `/Users/denis.ceka/Documents/projects/harbor/apps/app/vite.config.ts`, sostituire il blocco `server:` esistente:

```typescript
	server: {
		proxy: {
			"/auth": {
				target: serverUrl,
				changeOrigin: true
			}
		}
	},
```

con:

```typescript
	server: {
		host: true, // ascolta su 0.0.0.0 dentro il container
		port: 3000,
		proxy: {
			"/auth": {
				target: serverUrl,
				changeOrigin: true
			}
		},
		watch: {
			// polling necessario per HMR affidabile su bind-mount Docker (macOS/Windows)
			usePolling: true,
			interval: 300
		}
	},
```

- [ ] **Step 2: Creare il Dockerfile app**

File `/Users/denis.ceka/Documents/projects/harbor/apps/app/Dockerfile`:

```dockerfile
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
```

- [ ] **Step 3: Verificare build dello stage prod**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && docker build -f apps/app/Dockerfile --target prod -t harbor-app:test .
```
Expected: build completa senza errori. Se `.output` non esiste (TanStack Start config diverso), vedere Task 7 troubleshooting per path alternativo (`dist/` o `build/`).

- [ ] **Step 4: Verificare presenza server entry**

Run:
```bash
docker run --rm --entrypoint sh harbor-app:test -c "ls .output/server/index.mjs"
```
Expected: stampa `.output/server/index.mjs`.

- [ ] **Step 5: Commit**

```bash
cd /Users/denis.ceka/Documents/projects/harbor
git add apps/app/Dockerfile apps/app/vite.config.ts
git commit -m "feat(docker): add multi-stage Dockerfile for app + container HMR config"
```

---

## Task 4: Config statica Traefik (dev)

**Files:**
- Create: `/Users/denis.ceka/Documents/projects/harbor/infra/traefik/traefik.dev.yml`

- [ ] **Step 1: Creare la config statica Traefik**

File `/Users/denis.ceka/Documents/projects/harbor/infra/traefik/traefik.dev.yml`:

```yaml
# Static config Traefik — sviluppo
api:
  dashboard: true
  insecure: true # dashboard su :8080 senza auth — SOLO dev

entryPoints:
  web:
    address: ":80"

providers:
  docker:
    exposedByDefault: false # solo container con label traefik.enable=true
    watch: true

log:
  level: INFO

accessLog: {}
```

- [ ] **Step 2: Validare la sintassi YAML**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && docker run --rm -v "$PWD/infra/traefik/traefik.dev.yml:/etc/traefik/traefik.yml:ro" traefik:v3.3 traefik --help >/dev/null && echo "yaml mount ok"
```
Expected: stampa `yaml mount ok` (il mount è valido; la validazione piena avviene al primo `compose up` in Task 6).

- [ ] **Step 3: Commit**

```bash
cd /Users/denis.ceka/Documents/projects/harbor
git add infra/traefik/traefik.dev.yml
git commit -m "feat(docker): add Traefik dev static config"
```

---

## Task 5: Docker Compose sviluppo

**Files:**
- Create: `/Users/denis.ceka/Documents/projects/harbor/docker-compose.yml`
- Delete: `/Users/denis.ceka/Documents/projects/harbor/apps/backend/docker-compose.yml`

Contesto routing Traefik (dev):
- `/` → app `:3000`
- `/api`, `/auth`, `/docs` → backend `:3004`

Nota: le rotte NestJS sono `@Controller('auth')` → `/auth/*`, Scalar su `/docs`. Il diagramma target usa `/api` come prefisso: qui instradiamo `/api`, `/auth`, `/docs` tutte al backend, così sia il prefisso generico che le rotte auth/docs funzionano senza toccare il codice Nest.

- [ ] **Step 1: Creare `docker-compose.yml`**

File `/Users/denis.ceka/Documents/projects/harbor/docker-compose.yml`:

```yaml
name: harbor

services:
  traefik:
    image: traefik:v3.3
    container_name: harbor-traefik
    restart: unless-stopped
    ports:
      - "80:80"
      - "8080:8080" # dashboard dev
    volumes:
      - ./infra/traefik/traefik.dev.yml:/etc/traefik/traefik.yml:ro
      - /var/run/docker.sock:/var/run/docker.sock:ro
    networks:
      - harbor

  postgres:
    image: postgres:17-alpine
    container_name: harbor-postgres
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - harbor_postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 5s
      timeout: 5s
      retries: 10
    networks:
      - harbor

  valkey:
    image: valkey/valkey:8-alpine
    container_name: harbor-valkey
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - harbor_valkey_data:/data
    healthcheck:
      test: ["CMD", "valkey-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10
    networks:
      - harbor

  backend:
    build:
      context: .
      dockerfile: apps/backend/Dockerfile
      target: dev
    container_name: harbor-backend
    restart: unless-stopped
    env_file: .env.docker
    environment:
      PORT: 3004
      DATABASE_URL: ${DATABASE_URL}
      DATABASE_SSL: ${DATABASE_SSL}
      NODE_ENV: ${NODE_ENV}
      BETTER_AUTH_URL: ${BETTER_AUTH_URL}
      BETTER_AUTH_SECRET: ${BETTER_AUTH_SECRET}
      VALKEY_URL: ${VALKEY_URL}
    volumes:
      # bind-mount codice per hot-reload
      - ./apps/backend:/app/apps/backend
      - ./packages:/app/packages
      # anonymous volume: non sovrascrivere node_modules del container
      - /app/node_modules
      - /app/apps/backend/node_modules
    depends_on:
      postgres:
        condition: service_healthy
      valkey:
        condition: service_healthy
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.backend.rule=PathPrefix(`/api`) || PathPrefix(`/auth`) || PathPrefix(`/docs`)"
      - "traefik.http.routers.backend.entrypoints=web"
      - "traefik.http.services.backend.loadbalancer.server.port=3004"
    networks:
      - harbor

  app:
    build:
      context: .
      dockerfile: apps/app/Dockerfile
      target: dev
    container_name: harbor-app
    restart: unless-stopped
    env_file: .env.docker
    environment:
      NODE_ENV: ${NODE_ENV}
      CLIENT_SERVER_URL: ${CLIENT_SERVER_URL}
    volumes:
      - ./apps/app:/app/apps/app
      - ./packages:/app/packages
      - /app/node_modules
      - /app/apps/app/node_modules
    depends_on:
      - backend
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.app.rule=PathPrefix(`/`)"
      - "traefik.http.routers.app.entrypoints=web"
      - "traefik.http.routers.app.priority=1" # priorità bassa: catch-all
      - "traefik.http.services.app.loadbalancer.server.port=3000"
    networks:
      - harbor

volumes:
  harbor_postgres_data:
  harbor_valkey_data:

networks:
  harbor:
    driver: bridge
```

- [ ] **Step 2: Eliminare il vecchio compose backend (sostituito dal root)**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && git rm apps/backend/docker-compose.yml
```
Expected: `rm 'apps/backend/docker-compose.yml'`.

- [ ] **Step 3: Validare la config compose**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && cp -n .env.docker.example .env.docker; docker compose config >/dev/null && echo "compose valid"
```
Expected: stampa `compose valid` (variabili interpolate senza errori).

- [ ] **Step 4: Commit**

```bash
cd /Users/denis.ceka/Documents/projects/harbor
git add docker-compose.yml
git commit -m "feat(docker): add dev compose with traefik, postgres, valkey, app, backend"
```

---

## Task 6: Avvio end-to-end dev + verifica routing

**Files:** nessun file nuovo — verifica di integrazione.

- [ ] **Step 1: Assicurarsi che `.env.docker` esista con un secret valido**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor
test -f .env.docker || cp .env.docker.example .env.docker
grep -q "change_me_dev_secret" .env.docker && echo "RICORDA: sostituire BETTER_AUTH_SECRET con: openssl rand -base64 32"
```
Expected: se il secret è ancora il placeholder, stampa il reminder. Sostituirlo manualmente prima di procedere.

- [ ] **Step 2: Build + avvio stack**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && docker compose up --build -d
```
Expected: tutti i servizi `Started`. Nessun exit code ≠0.

- [ ] **Step 3: Verificare stato container**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && docker compose ps
```
Expected: `traefik`, `postgres`, `valkey`, `backend`, `app` tutti `running`; postgres e valkey `healthy`.

- [ ] **Step 4: Verificare che il backend risponda via Traefik**

Run:
```bash
sleep 8 && curl -s -o /dev/null -w "%{http_code}\n" http://localhost/docs
```
Expected: `200` (Scalar API reference servita dal backend attraverso Traefik).

- [ ] **Step 5: Verificare che l'app risponda via Traefik**

Run:
```bash
curl -s -o /dev/null -w "%{http_code}\n" http://localhost/
```
Expected: `200` (TanStack Start SSR servita attraverso Traefik).

- [ ] **Step 6: Verificare hot-reload backend**

Modificare `apps/backend/src/app.controller.ts` (es. cambiare la stringa di un messaggio), salvare, poi:

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && docker compose logs --tail 20 backend | grep -i "restart\|watch\|compiled\|starting" || echo "controlla i log manualmente"
```
Expected: NestJS `--watch` ricompila (log di ricompilazione). Ripristinare la modifica dopo la verifica.

- [ ] **Step 7: Teardown**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && docker compose down
```
Expected: tutti i container `Removed`, volumi preservati.

- [ ] **Step 8: Commit (nessuna modifica file — checkpoint documentale)**

Se durante il debug sono stati modificati file, committarli con messaggio dedicato. Altrimenti saltare questo step.

---

## Task 7: Compose prod + Dockerfile migrations Drizzle

**Files:**
- Create: `/Users/denis.ceka/Documents/projects/harbor/docker-compose.prod.yml`

Contesto: in prod si usano gli stage `prod` dei Dockerfile (no bind-mount, no HMR). Le migrations Drizzle vanno eseguite **prima** che il backend accetti traffico. Si usa un servizio `migrate` one-shot che gira `drizzle-kit migrate` e poi esce; il backend dipende dal suo completamento.

- [ ] **Step 1: Creare `docker-compose.prod.yml`**

File `/Users/denis.ceka/Documents/projects/harbor/docker-compose.prod.yml`:

```yaml
name: harbor-prod

services:
  traefik:
    image: traefik:v3.3
    container_name: harbor-traefik
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    command:
      - "--providers.docker=true"
      - "--providers.docker.exposedbydefault=false"
      - "--entrypoints.web.address=:80"
      - "--entrypoints.websecure.address=:443"
      # TLS ACME (Let's Encrypt) — impostare email reale prima del deploy
      - "--certificatesresolvers.le.acme.email=admin@example.com"
      - "--certificatesresolvers.le.acme.storage=/acme/acme.json"
      - "--certificatesresolvers.le.acme.httpchallenge.entrypoint=web"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
      - harbor_acme:/acme
    networks:
      - harbor

  postgres:
    image: postgres:17-alpine
    container_name: harbor-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${POSTGRES_DB}
      POSTGRES_USER: ${POSTGRES_USER}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - harbor_postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 5s
      timeout: 5s
      retries: 10
    networks:
      - harbor

  valkey:
    image: valkey/valkey:8-alpine
    container_name: harbor-valkey
    restart: unless-stopped
    volumes:
      - harbor_valkey_data:/data
    healthcheck:
      test: ["CMD", "valkey-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10
    networks:
      - harbor

  migrate:
    build:
      context: .
      dockerfile: apps/backend/Dockerfile
      target: build # lo stage build ha drizzle-kit + sorgenti
    container_name: harbor-migrate
    env_file: .env.docker
    working_dir: /app/apps/backend
    command: ["pnpm", "db:migrate"]
    depends_on:
      postgres:
        condition: service_healthy
    restart: "no"
    networks:
      - harbor

  backend:
    build:
      context: .
      dockerfile: apps/backend/Dockerfile
      target: prod
    container_name: harbor-backend
    restart: unless-stopped
    env_file: .env.docker
    depends_on:
      postgres:
        condition: service_healthy
      valkey:
        condition: service_healthy
      migrate:
        condition: service_completed_successfully
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.backend.rule=Host(`${DOMAIN}`) && (PathPrefix(`/api`) || PathPrefix(`/auth`) || PathPrefix(`/docs`))"
      - "traefik.http.routers.backend.entrypoints=websecure"
      - "traefik.http.routers.backend.tls.certresolver=le"
      - "traefik.http.services.backend.loadbalancer.server.port=3004"
    networks:
      - harbor

  app:
    build:
      context: .
      dockerfile: apps/app/Dockerfile
      target: prod
    container_name: harbor-app
    restart: unless-stopped
    env_file: .env.docker
    depends_on:
      - backend
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.app.rule=Host(`${DOMAIN}`)"
      - "traefik.http.routers.app.entrypoints=websecure"
      - "traefik.http.routers.app.tls.certresolver=le"
      - "traefik.http.routers.app.priority=1"
      - "traefik.http.services.app.loadbalancer.server.port=3000"
    networks:
      - harbor

volumes:
  harbor_postgres_data:
  harbor_valkey_data:
  harbor_acme:

networks:
  harbor:
    driver: bridge
```

- [ ] **Step 2: Aggiungere `DOMAIN` al template env**

Nel file `/Users/denis.ceka/Documents/projects/harbor/.env.docker.example`, in fondo aggiungere:

```bash
# ==== Prod only ====
# dominio pubblico per routing Traefik + TLS
DOMAIN=harbor.example.com
```

- [ ] **Step 3: Validare la config compose prod**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && DOMAIN=harbor.example.com docker compose -f docker-compose.prod.yml config >/dev/null && echo "prod compose valid"
```
Expected: stampa `prod compose valid`.

- [ ] **Step 4: Verificare che lo stage build esponga `db:migrate`**

Run:
```bash
cd /Users/denis.ceka/Documents/projects/harbor && grep '"db:migrate"' apps/backend/package.json
```
Expected: stampa la riga `"db:migrate": "drizzle-kit migrate"` (conferma che il servizio `migrate` ha il comando corretto).

- [ ] **Step 5: Commit**

```bash
cd /Users/denis.ceka/Documents/projects/harbor
git add docker-compose.prod.yml .env.docker.example
git commit -m "feat(docker): add prod compose with TLS, drizzle migrate job"
```

---

## Task 8: Documentazione uso Docker

**Files:**
- Create: `/Users/denis.ceka/Documents/projects/harbor/docs/DOCKER.md`

- [ ] **Step 1: Creare la guida**

File `/Users/denis.ceka/Documents/projects/harbor/docs/DOCKER.md`:

````markdown
# Harbor — Docker

## Architettura

```
Browser :80 ──> Traefik ──> /            ──> app (TanStack Start :3000)
                        └──> /api /auth /docs ──> backend (NestJS :3004)
                                                     ├──> postgres :5432
                                                     └──> valkey :6379
```

- `packages/*` (`@repo/contracts`, `@repo/env`, `@repo/ui`) restano condivisi
  via pnpm workspace: in dev montati (bind-mount), in prod bakeati nell'immagine
  tramite `pnpm deploy --filter` (backend) e nel bundle Nitro (`.output`, app).

## Sviluppo

1. Copiare l'env e generare il secret:
   ```bash
   cp .env.docker.example .env.docker
   # sostituire BETTER_AUTH_SECRET con:
   openssl rand -base64 32
   ```
2. Avviare:
   ```bash
   docker compose up --build -d
   ```
3. Aprire:
   - App:            http://localhost/
   - API docs:       http://localhost/docs
   - Traefik board:  http://localhost:8080

Hot-reload attivo su `apps/app`, `apps/backend`, `packages/*` via bind-mount.

Stop:
```bash
docker compose down          # mantiene i dati
docker compose down -v       # cancella anche i volumi (DB reset)
```

## Produzione

Prerequisiti: DNS del dominio puntato all'host, porte 80/443 aperte.

1. Preparare `.env.docker` con valori reali (`DOMAIN`, `BETTER_AUTH_URL=https://DOMAIN/api`,
   `CLIENT_SERVER_URL=https://DOMAIN`, secret forti, `NODE_ENV=production`, `DATABASE_SSL` se serve).
2. Impostare l'email ACME reale in `docker-compose.prod.yml` (`certificatesresolvers.le.acme.email`).
3. Deploy:
   ```bash
   docker compose -f docker-compose.prod.yml up --build -d
   ```
   Il servizio `migrate` gira `drizzle-kit migrate` e completa **prima** che il backend parta.

Aggiornamento (nuova release):
```bash
git pull
docker compose -f docker-compose.prod.yml up --build -d
```

## Troubleshooting

- **App build non produce `.output`**: verificare l'output di TanStack Start/Nitro.
  Se il server bundle è in `dist/` o `build/`, aggiornare i path nello stage `prod`
  di `apps/app/Dockerfile` e il `CMD`.
- **`pnpm deploy` fallisce**: assicurarsi che `pnpm-lock.yaml` sia aggiornato
  (`pnpm install` in locale) e committato.
- **Env mancante a build-time**: `@repo/env` valida gli env all'import. Se il
  `vite build` richiede env, passarli come build arg o `ARG`/`ENV` nello stage build.
- **HMR non scatta su macOS/Windows**: il polling è già attivo in `vite.config.ts`.
  Per il backend, NestJS `--watch` usa già il file system del bind-mount.
- **Porta 80 occupata**: fermare altri Traefik/nginx locali o cambiare il mapping
  porte del servizio `traefik` nel compose.
````

- [ ] **Step 2: Commit**

```bash
cd /Users/denis.ceka/Documents/projects/harbor
git add docs/DOCKER.md
git commit -m "docs(docker): add usage and deployment guide"
```

---

## Self-Review (già eseguita in fase di scrittura)

**Spec coverage:**
- Dockerizzare backend → Task 2 (Dockerfile) + Task 5/7 (compose) ✅
- Dockerizzare frontend → Task 3 + Task 5/7 ✅
- Packages condivisi accessibili ovunque → bind-mount dev (Task 5) + `pnpm deploy`/Nitro bundle prod (Task 2/3) ✅
- Traefik → Task 4 (config) + Task 5/7 (routing) ✅
- Valkey → Task 5/7 ✅
- Dev + Prod → Task 5 (dev) + Task 7 (prod) ✅
- `apps/web` tenuto com'è → non toccato ✅
- Backend NestJS non riscritto → confermato, solo infra ✅

**Placeholder scan:** nessun TBD/TODO/"add appropriate X". Tutti i file hanno contenuto completo.

**Type/name consistency:** porte (3000 app, 3004 backend, 5432 pg, 6379 valkey), nomi servizi (`postgres`, `valkey`, `backend`, `app`, `traefik`), env keys (`DATABASE_URL`, `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `CLIENT_SERVER_URL`, `VALKEY_URL`, `DOMAIN`) coerenti tra `.env.docker.example`, Dockerfile, compose dev e prod, docs.

**Rischi noti (documentati in Task 8 troubleshooting):**
1. Path output TanStack Start (`.output` assunto) — verificare al primo build (Task 3 Step 3-4).
2. Env validati a import-time da `@repo/env` — possibile fallire il `vite build`; mitigazione in troubleshooting.
3. `VALKEY_URL` è predisposto nell'env ma il wiring applicativo (session store better-auth su Valkey) NON è incluso: è cablaggio infra, non codice. Se serve usare Valkey come store sessioni, va aggiunto un task applicativo separato.
