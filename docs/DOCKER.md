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
   `CLIENT_SERVER_URL=http://backend:3004`, secret forti, `NODE_ENV=production`, `DATABASE_SSL` se serve).
2. Impostare l'email ACME reale in `docker-compose.prod.yml` (`certificatesresolvers.le.acme.email`).
3. Deploy:
   ```bash
   docker compose --env-file .env.docker -f docker-compose.prod.yml up --build -d
   ```
   Il servizio `migrate` gira `drizzle-kit migrate` e completa **prima** che il backend parta.

Aggiornamento (nuova release):
```bash
git pull
docker compose --env-file .env.docker -f docker-compose.prod.yml up --build -d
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
- **Backend prod non parte / "Cannot find module '@repo/env/server'"**: i package
  workspace (`@repo/env`, `@repo/contracts`) esportano TypeScript grezzo e `nest build`
  (tsc, no bundling) li lascia come import esterni che Node non carica da node_modules.
  Prima di usare lo stage `prod` in produzione, bundlare il backend (nest + webpack) o
  dare a quei package uno step di build con export JS. Da verificare con un run reale del container.
- **Valkey predisposto ma non usato**: il servizio `valkey` e `VALKEY_URL` sono cablati
  nell'infra ma il backend non li consuma ancora (nessun client redis/valkey nel codice).
  È una predisposizione: quando servirà cache/session store, aggiungere il client nel backend
  e `VALKEY_URL` allo schema di `packages/env/server.ts`.
