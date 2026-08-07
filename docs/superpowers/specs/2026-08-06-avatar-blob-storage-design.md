# Design: Storage immagine profilo su blob separato (MinIO)

## Contesto

`users.image` (`apps/backend/src/database/schema/auth.ts:19`) è oggi una colonna `text` pensata per contenere l'immagine profilo come base64/data-URI. Questo ha un costo di spazio su Postgres non indifferente (base64 gonfia ~33% le dimensioni + vive dentro la riga `users`, gonfiando indici/vacuum/backup). Nessuna infrastruttura di blob storage esiste ancora nel repo (nessun S3/MinIO/R2, nessuna dipendenza upload, nessun servizio storage in `docker-compose.yml`/`docker-compose.prod.yml`).

Il flow di upload è già scaffolded lato frontend ma non funzionante:
- `apps/app/src/routes/_dashboard/profile/index.tsx` ha un `<input type="file">` nascosto senza `onChange`.
- `apps/app/src/components/ImageProfile.tsx` legge `me?.image` e lo passa direttamente come `src` di un `<img>`.
- `packages/contracts/src/auth.ts` definisce già `image: z.string().optional()` in `meResponseSchema`.
- `AuthService.updateProfile` (`apps/backend/src/auth/services/auth.service.ts`) è uno stub non implementato.

Non ci sono dati in produzione da migrare (feature non ancora live).

## Decisioni chiave

- **Storage backend**: MinIO self-hosted come nuovo servizio nel `docker-compose`, sullo stesso VPS. Nessun costo aggiuntivo, nessun account esterno. API S3-compatibile via `@aws-sdk/client-s3`.
- **Upload flow**: proxy via backend. Il client invia il file al backend NestJS (multipart), il backend valida/ridimensiona e scrive su MinIO. Nessun presigned URL diretto al client.
- **Serving**: proxy via backend. `GET /api/avatars/:userId`, protetto da `@Authenticated()` (coerente col resto delle API, sfrutta il cookie httpOnly già presente su richieste same-origin via Traefik).
- **DB**: `users.image` smette di contenere base64 e contiene una **key** interna dell'oggetto MinIO (es. `avatars/<userId>/<uuid>.webp`), non un URL pubblico assoluto.
- **Elaborazione immagine**: resize a 512x512 + conversione webp via `sharp` lato backend, prima dell'upload. Validazione mime whitelist (`image/png`, `image/jpeg`, `image/webp`) e size massima 5MB pre-resize.
- **Migrazione dati**: non necessaria, nessun utente ha oggi un'immagine base64 popolata.

## Componenti

### 1. Docker Compose

Nuovo servizio `minio` in `docker-compose.yml` e `docker-compose.prod.yml`:
- Image `minio/minio`, comando `server /data --console-address ":9001"`.
- Volume persistente `harbor_minio_data:/data`.
- Solo sulla network interna `harbor`, nessuna porta esposta pubblicamente, nessuna route Traefik (il backend è l'unico consumer).
- Env `MINIO_ROOT_USER` / `MINIO_ROOT_PASSWORD` in `.env.docker` (analoghi a `POSTGRES_USER`/`POSTGRES_PASSWORD`).

### 2. `packages/env/server.ts`

Nuove variabili validate:
- `S3_ENDPOINT` (es. `http://minio:9000`)
- `S3_ACCESS_KEY`
- `S3_SECRET_KEY`
- `S3_BUCKET` (default `avatars`)

### 3. Nuovo modulo `apps/backend/src/storage/`

Pattern coerente con `apps/backend/src/organizations/`:
- `storage.service.ts`: wrapper `@aws-sdk/client-s3`.
  - `ensureBucket()`: verifica/crea il bucket all'avvio.
  - `putObject(key, buffer, contentType)`
  - `getObject(key)`: ritorna stream + content-type.
  - `deleteObject(key)`: best-effort, non blocca il flow chiamante se fallisce.
- `storage.module.ts`: esporta `StorageService`.

### 4. `AuthService` (`apps/backend/src/auth/services/auth.service.ts`)

Sostituisce lo stub `updateProfile` con `updateAvatar(userId, file)`:
1. Valida mime (whitelist) e size (max 5MB) del file ricevuto.
2. Resize 512x512 + conversione webp via `sharp`.
3. Genera key `avatars/<userId>/<uuid>.webp`.
4. Upload su MinIO via `StorageService.putObject`.
5. Aggiorna `users.image` con la nuova key (drizzle diretto, non passa dall'update-user API di better-auth).
6. Elimina la vecchia key su MinIO (best-effort, non blocca la risposta se fallisce).

Ordine operazioni: storage prima, poi DB. Se lo scrivere su DB fallisce dopo un upload riuscito, il file orfano su MinIO è accettato come edge case non bloccante (ripulibile in futuro con un job di garbage collection, fuori scope).

### 5. `AuthController` (`apps/backend/src/auth/auth.controller.ts`)

- `POST /auth/me/avatar` — multipart (`FileInterceptor`, limite Multer 5MB), `@Authenticated()`. Chiama `updateAvatar`, ritorna `MeResponseDto` aggiornato.
- `GET /avatars/:userId` — `@Authenticated()`. Legge la key da `users.image` per lo `userId`, la recupera da MinIO via `StorageService.getObject`, la stream-a in risposta con `Content-Type: image/webp` e `Cache-Control: private, max-age=3600`. Se nessuna key presente → `404`.

### 6. Contracts (`packages/contracts/src/auth.ts`)

Nessun cambio di tipo: `meResponseSchema.image` resta `z.string().optional()`. Cambia solo la semantica del valore: da base64/data-URI a path relativo tipo `/api/avatars/<userId>`.

### 7. Frontend

- `apps/app/src/routes/_dashboard/profile/index.tsx`: wire `onChange` sul file input esistente → mutation che invia `FormData` a `POST /api/auth/me/avatar`, invalida `meQuery()` al successo.
- `apps/app/src/components/ImageProfile.tsx`: nessun cambio, continua a usare `src={image}` direttamente (funziona già con path relativo).

## Error handling

- Mime non valido → `400 BadRequestException`.
- Size oltre il limite → rigettato a livello Multer/interceptor, `400`.
- Upload su MinIO fallisce → `500`, log, DB non toccato.
- `GET /avatars/:userId` senza key presente → `404`.
- Eliminazione account: la cascade `onDelete: cascade` esistente su altre tabelle non tocca MinIO. Gap accettato per questa iterazione — l'eliminazione dell'oggetto MinIO associato all'utente eliminato non è nello scope corrente (nota come debito tecnico, non richiede fix immediato).

## Testing

- Unit test `StorageService` con mock del client S3 (put/get/delete).
- Unit test `AuthService.updateAvatar`: mime invalido rigettato, `sharp` chiamato con i parametri di resize corretti, key generata nel formato atteso, vecchia key cancellata dopo un upload riuscito.
- E2E leggero (opzionale) sul controller: upload → `me` ritorna la nuova image key → `GET /avatars/:userId` ritorna i byte attesi.
