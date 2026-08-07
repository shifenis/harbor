# Avatar Blob Storage (MinIO) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move user profile images off base64-in-column to a self-hosted MinIO blob store, proxied through the NestJS backend for both upload (with resize) and serving.

**Architecture:** New `minio` service in docker-compose (internal network only). New `StorageService` wraps `@aws-sdk/client-s3` (MinIO speaks the S3 API). `AuthService.updateAvatar` validates + resizes (sharp → 512×512 webp) + uploads, storing the object **key** in `users.image`. `AuthController` exposes `POST /auth/me/avatar` (multipart upload) and `GET /auth/avatar/:userId` (authenticated stream). `me()` maps the stored key to the relative path `/auth/avatar/<userId>` so the existing frontend `<img src>` works unchanged. Both routes live under the `auth` controller because vite only proxies `/auth` → backend in dev.

**Tech Stack:** NestJS 11, drizzle-orm, `@aws-sdk/client-s3`, `sharp`, MinIO, `@nestjs/platform-express` (`FileInterceptor`/Multer), TanStack Start/Query, zod contracts.

---

## File Structure

**Backend:**
- Create: `apps/backend/src/storage/storage.service.ts` — S3/MinIO wrapper (put/get/delete + ensure bucket).
- Create: `apps/backend/src/storage/storage.module.ts` — exports `StorageService`.
- Create: `apps/backend/src/storage/storage.service.spec.ts` — unit tests (mock S3 client).
- Create: `apps/backend/src/auth/services/avatar.util.ts` — pure helpers: mime validation + sharp processing + key generation.
- Create: `apps/backend/src/auth/services/avatar.util.spec.ts` — unit tests for the helpers.
- Modify: `apps/backend/src/auth/services/auth.service.ts` — replace `updateProfile` stub with `updateAvatar`, `getAvatar`; map `image` → path in `me()`.
- Modify: `apps/backend/src/auth/auth.controller.ts` — add `POST me/avatar`, `GET avatar/:userId`.
- Modify: `apps/backend/src/auth/auth.module.ts` — import `StorageModule`.
- Modify: `packages/env/server.ts` — add `S3_*` env vars.

**Infra:**
- Modify: `docker-compose.yml`, `docker-compose.prod.yml` — add `minio` service + volume.
- Modify: `.env.docker.example` — document MinIO + S3 vars.

**Frontend:**
- Modify: `apps/app/src/lib/queries/auth.ts` — add `useUpdateAvatar` mutation.
- Modify: `apps/app/src/routes/_dashboard/profile/index.tsx` — wire `onChange` on the file input.

---

## Task 1: Install dependencies

**Files:**
- Modify: `apps/backend/package.json` (via pnpm)

- [ ] **Step 1: Add runtime + dev deps**

Run (from repo root):

```bash
pnpm --filter backend add @aws-sdk/client-s3 sharp
pnpm --filter backend add -D @types/multer
```

- [ ] **Step 2: Verify install**

Run:

```bash
ls apps/backend/node_modules/@aws-sdk/client-s3 && ls apps/backend/node_modules/sharp && ls apps/backend/node_modules/@types/multer
```

Expected: all three paths listed, no error.

- [ ] **Step 3: Commit**

```bash
git add apps/backend/package.json pnpm-lock.yaml
git commit -m "chore(backend): add s3 client, sharp, multer types for avatar storage"
```

---

## Task 2: Backend env vars for S3/MinIO

**Files:**
- Modify: `packages/env/server.ts:15-25`

- [ ] **Step 1: Add S3 vars to the `server` schema**

In `packages/env/server.ts`, replace the `server` object (currently lines 15-25) with:

```ts
const server = {
	PORT: z.coerce.number().default(3001),
  NODE_ENV: z.enum(ENV_VALUES).default("development"),
	DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
	DATABASE_SSL: z
  .enum(["true", "false"])
  .default("false")
  .transform((val) => val === "true"),
  BETTER_AUTH_URL: z.string().min(1, "BETTER_AUTH_URL is required"),
  BETTER_AUTH_SECRET: z.string().min(1, "BETTER_AUTH_SECRET is required"),
  S3_ENDPOINT: z.string().min(1, "S3_ENDPOINT is required"),
  S3_ACCESS_KEY: z.string().min(1, "S3_ACCESS_KEY is required"),
  S3_SECRET_KEY: z.string().min(1, "S3_SECRET_KEY is required"),
  S3_BUCKET: z.string().min(1).default("avatars"),
} satisfies EnvShape;
```

`buildRuntimeEnv(server)` (line 29) already maps every key from `process.env`, so no other change is needed here.

- [ ] **Step 2: Document vars in `.env.docker.example`**

In `.env.docker.example`, add a new block after the `# ==== Valkey ====` block (after the `VALKEY_URL` line):

```
# ==== MinIO (S3-compatible blob storage) ====
MINIO_ROOT_USER=harbor
MINIO_ROOT_PASSWORD=harbor_dev_password
# host "minio" = nome servizio compose, NON localhost
S3_ENDPOINT=http://minio:9000
S3_ACCESS_KEY=harbor
S3_SECRET_KEY=harbor_dev_password
S3_BUCKET=avatars
```

- [ ] **Step 3: Typecheck the env package**

Run:

```bash
pnpm --filter @repo/env exec tsc --noEmit
```

Expected: no errors. (If the package has no such script/target, run `pnpm --filter backend exec tsc --noEmit` in Task 7 instead — the env types are consumed there.)

- [ ] **Step 4: Commit**

```bash
git add packages/env/server.ts .env.docker.example
git commit -m "feat(env): add S3/MinIO config vars for avatar storage"
```

---

## Task 3: Add MinIO service to docker-compose

**Files:**
- Modify: `docker-compose.yml`
- Modify: `docker-compose.prod.yml`

- [ ] **Step 1: Add `minio` service to `docker-compose.yml`**

In `docker-compose.yml`, add this service block after the `valkey` service block (before `backend`):

```yaml
  minio:
    image: minio/minio:latest
    container_name: harbor-minio
    restart: unless-stopped
    command: server /data --console-address ":9001"
    env_file: .env.docker
    environment:
      MINIO_ROOT_USER: ${MINIO_ROOT_USER}
      MINIO_ROOT_PASSWORD: ${MINIO_ROOT_PASSWORD}
    ports:
      - "9001:9001" # console web dev
    volumes:
      - harbor_minio_data:/data
    healthcheck:
      test: ["CMD", "mc", "ready", "local"]
      interval: 5s
      timeout: 5s
      retries: 10
    networks:
      - harbor
```

Then add `harbor_minio_data:` under the top-level `volumes:` key (which currently lists `harbor_postgres_data:` and `harbor_valkey_data:`):

```yaml
volumes:
  harbor_postgres_data:
  harbor_valkey_data:
  harbor_minio_data:
```

Also add a `minio` dependency to the `backend` service `depends_on:` block so the backend waits for it. The backend's `depends_on` currently lists `postgres` and `valkey`; add:

```yaml
      minio:
        condition: service_healthy
```

- [ ] **Step 2: Add `minio` service to `docker-compose.prod.yml`**

In `docker-compose.prod.yml`, add this service block after the `valkey` service (before `migrate`). Note: no `ports` exposed in prod — internal network only.

```yaml
  minio:
    image: minio/minio:latest
    container_name: harbor-minio
    restart: unless-stopped
    command: server /data --console-address ":9001"
    env_file: .env.docker
    environment:
      MINIO_ROOT_USER: ${MINIO_ROOT_USER}
      MINIO_ROOT_PASSWORD: ${MINIO_ROOT_PASSWORD}
    volumes:
      - harbor_minio_data:/data
    healthcheck:
      test: ["CMD", "mc", "ready", "local"]
      interval: 5s
      timeout: 5s
      retries: 10
    networks:
      - harbor
```

Then add `harbor_minio_data:` under the top-level `volumes:` key (currently `harbor_postgres_data:`, `harbor_valkey_data:`, `harbor_acme:`):

```yaml
volumes:
  harbor_postgres_data:
  harbor_valkey_data:
  harbor_minio_data:
  harbor_acme:
```

Also add to the `backend` service `depends_on:` in prod:

```yaml
      minio:
        condition: service_healthy
```

- [ ] **Step 3: Validate compose files parse**

Run:

```bash
docker compose -f docker-compose.yml config >/dev/null && echo "dev OK"
docker compose -f docker-compose.prod.yml config >/dev/null && echo "prod OK"
```

Expected: `dev OK` and `prod OK`. (Warnings about unset `${DOMAIN}` in prod are fine.)

- [ ] **Step 4: Commit**

```bash
git add docker-compose.yml docker-compose.prod.yml
git commit -m "feat(docker): add self-hosted MinIO service for avatar blobs"
```

---

## Task 4: Avatar processing helpers (pure functions, TDD)

These are pure, easily-testable helpers so the heavy `sharp`/DB logic in `AuthService` stays thin.

**Files:**
- Create: `apps/backend/src/auth/services/avatar.util.ts`
- Test: `apps/backend/src/auth/services/avatar.util.spec.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/backend/src/auth/services/avatar.util.spec.ts`:

```ts
import { BadRequestException } from '@nestjs/common';
import { assertValidImageMime, buildAvatarKey } from './avatar.util';

describe('avatar.util', () => {
  describe('assertValidImageMime', () => {
    it('accepts png, jpeg, webp', () => {
      expect(() => assertValidImageMime('image/png')).not.toThrow();
      expect(() => assertValidImageMime('image/jpeg')).not.toThrow();
      expect(() => assertValidImageMime('image/webp')).not.toThrow();
    });

    it('rejects other mime types with BadRequestException', () => {
      expect(() => assertValidImageMime('image/gif')).toThrow(
        BadRequestException,
      );
      expect(() => assertValidImageMime('application/pdf')).toThrow(
        BadRequestException,
      );
    });
  });

  describe('buildAvatarKey', () => {
    it('builds a key namespaced by userId ending in .webp', () => {
      const key = buildAvatarKey('user-123');
      expect(key).toMatch(/^avatars\/user-123\/[0-9a-f-]{36}\.webp$/);
    });

    it('generates a unique key each call', () => {
      expect(buildAvatarKey('u')).not.toBe(buildAvatarKey('u'));
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm --filter backend exec jest avatar.util -v
```

Expected: FAIL — `Cannot find module './avatar.util'`.

- [ ] **Step 3: Write minimal implementation**

Create `apps/backend/src/auth/services/avatar.util.ts`:

```ts
import { randomUUID } from 'node:crypto';
import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

export const ALLOWED_AVATAR_MIME = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5MB
export const AVATAR_SIZE = 512;
export const AVATAR_CONTENT_TYPE = 'image/webp';

export function assertValidImageMime(mime: string): void {
  if (!ALLOWED_AVATAR_MIME.includes(mime as (typeof ALLOWED_AVATAR_MIME)[number])) {
    throw new BadRequestException(
      `Unsupported image type: ${mime}. Allowed: ${ALLOWED_AVATAR_MIME.join(', ')}`,
    );
  }
}

export function buildAvatarKey(userId: string): string {
  return `avatars/${userId}/${randomUUID()}.webp`;
}

export async function processAvatar(input: Buffer): Promise<Buffer> {
  return sharp(input)
    .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
    .webp({ quality: 82 })
    .toBuffer();
}
```

- [ ] **Step 4: Run test to verify it passes**

Run:

```bash
pnpm --filter backend exec jest avatar.util -v
```

Expected: PASS (all 4 tests green).

- [ ] **Step 5: Commit**

```bash
git add apps/backend/src/auth/services/avatar.util.ts apps/backend/src/auth/services/avatar.util.spec.ts
git commit -m "feat(auth): add avatar processing helpers (mime check, key gen, resize)"
```

---

## Task 5: StorageService (S3/MinIO wrapper, TDD)

**Files:**
- Create: `apps/backend/src/storage/storage.service.ts`
- Create: `apps/backend/src/storage/storage.module.ts`
- Test: `apps/backend/src/storage/storage.service.spec.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/backend/src/storage/storage.service.spec.ts`. The S3 client is injected so it can be mocked:

```ts
import { StorageService } from './storage.service';

describe('StorageService', () => {
  const send = jest.fn();
  const fakeClient = { send } as any;
  let service: StorageService;

  beforeEach(() => {
    send.mockReset();
    service = new StorageService(fakeClient, 'avatars');
  });

  it('putObject sends a PutObjectCommand with key, body, content-type', async () => {
    send.mockResolvedValueOnce({});
    await service.putObject('avatars/u/1.webp', Buffer.from('x'), 'image/webp');

    expect(send).toHaveBeenCalledTimes(1);
    const command = send.mock.calls[0][0];
    expect(command.input).toMatchObject({
      Bucket: 'avatars',
      Key: 'avatars/u/1.webp',
      ContentType: 'image/webp',
    });
  });

  it('deleteObject swallows errors (best-effort)', async () => {
    send.mockRejectedValueOnce(new Error('boom'));
    await expect(service.deleteObject('avatars/u/1.webp')).resolves.toBeUndefined();
  });

  it('getObject returns the body stream and content type', async () => {
    const body = { pipe: jest.fn() };
    send.mockResolvedValueOnce({ Body: body, ContentType: 'image/webp' });

    const result = await service.getObject('avatars/u/1.webp');
    expect(result.body).toBe(body);
    expect(result.contentType).toBe('image/webp');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm --filter backend exec jest storage.service -v
```

Expected: FAIL — `Cannot find module './storage.service'`.

- [ ] **Step 3: Write minimal implementation**

Create `apps/backend/src/storage/storage.service.ts`:

```ts
import { Readable } from 'node:stream';
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  Inject,
  Injectable,
  Logger,
  type OnModuleInit,
} from '@nestjs/common';
import { backendEnv } from '@repo/env/server';

export const S3_CLIENT = Symbol('S3_CLIENT');
export const S3_BUCKET = Symbol('S3_BUCKET');

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);

  constructor(
    @Inject(S3_CLIENT) private readonly client: S3Client,
    @Inject(S3_BUCKET) private readonly bucket: string,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureBucket();
  }

  async ensureBucket(): Promise<void> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      this.logger.log(`Bucket "${this.bucket}" missing, creating it`);
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
    }
  }

  async putObject(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
  }

  async getObject(
    key: string,
  ): Promise<{ body: Readable; contentType?: string }> {
    const output = await this.client.send(
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
    );
    return {
      body: output.Body as Readable,
      contentType: output.ContentType,
    };
  }

  async deleteObject(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
      );
    } catch (error) {
      this.logger.warn(`Failed to delete object ${key}`, error);
    }
  }
}

export function createS3Client(): S3Client {
  return new S3Client({
    endpoint: backendEnv.S3_ENDPOINT,
    region: 'us-east-1',
    forcePathStyle: true, // required for MinIO
    credentials: {
      accessKeyId: backendEnv.S3_ACCESS_KEY,
      secretAccessKey: backendEnv.S3_SECRET_KEY,
    },
  });
}
```

Note: `ensureBucket` in the test path is not exercised (tests call the constructor directly and never `onModuleInit`), so the `HeadBucketCommand`/`CreateBucketCommand` imports are only used at runtime.

- [ ] **Step 4: Run test to verify it passes**

Run:

```bash
pnpm --filter backend exec jest storage.service -v
```

Expected: PASS (3 tests green).

- [ ] **Step 5: Create the module**

Create `apps/backend/src/storage/storage.module.ts`:

```ts
import { Module } from '@nestjs/common';
import { backendEnv } from '@repo/env/server';
import {
  createS3Client,
  S3_BUCKET,
  S3_CLIENT,
  StorageService,
} from './storage.service';

@Module({
  providers: [
    { provide: S3_CLIENT, useFactory: createS3Client },
    { provide: S3_BUCKET, useValue: backendEnv.S3_BUCKET },
    StorageService,
  ],
  exports: [StorageService],
})
export class StorageModule {}
```

- [ ] **Step 6: Commit**

```bash
git add apps/backend/src/storage/
git commit -m "feat(storage): add MinIO/S3 StorageService with put/get/delete"
```

---

## Task 6: AuthService — updateAvatar + getAvatar + me() mapping (TDD)

**Files:**
- Modify: `apps/backend/src/auth/services/auth.service.ts`
- Test: `apps/backend/src/auth/services/auth.service.spec.ts` (create)

- [ ] **Step 1: Write the failing test**

Create `apps/backend/src/auth/services/auth.service.spec.ts`. It mocks the `sharp`-based helper and the `StorageService`/DB so the test stays fast and deterministic:

```ts
import { BadRequestException } from '@nestjs/common';
import * as avatarUtil from './avatar.util';
import { AuthService } from './auth.service';

describe('AuthService.updateAvatar', () => {
  const putObject = jest.fn();
  const deleteObject = jest.fn();
  const getObject = jest.fn();
  const storage = { putObject, deleteObject, getObject } as any;

  const findFirst = jest.fn();
  const set = jest.fn();
  const where = jest.fn();
  const update = jest.fn(() => ({ set }));
  const db = {
    query: { users: { findFirst } },
    update,
  } as any;

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    set.mockReturnValue({ where });
    where.mockResolvedValue(undefined);
    // AuthService(authConfig, db, keysService, storage)
    service = new AuthService({} as any, db, {} as any, storage);
    jest
      .spyOn(avatarUtil, 'processAvatar')
      .mockResolvedValue(Buffer.from('processed'));
  });

  const file = (mime: string): Express.Multer.File =>
    ({ mimetype: mime, buffer: Buffer.from('raw'), size: 10 } as any);

  it('rejects a non-image mime type', async () => {
    await expect(
      service.updateAvatar('user-1', file('application/pdf')),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(putObject).not.toHaveBeenCalled();
  });

  it('processes, uploads, and persists the new key', async () => {
    findFirst
      .mockResolvedValueOnce({ image: null }) // pre-read old key
      .mockResolvedValueOnce({
        id: 'user-1',
        name: 'A',
        email: 'a@b.c',
        image: 'avatars/user-1/new.webp',
        emailVerified: true,
        appUser: { type: 'consulee' },
      }); // me() re-read

    const result = await service.updateAvatar('user-1', file('image/png'));

    expect(avatarUtil.processAvatar).toHaveBeenCalledTimes(1);
    expect(putObject).toHaveBeenCalledTimes(1);
    const [key, body, contentType] = putObject.mock.calls[0];
    expect(key).toMatch(/^avatars\/user-1\/.+\.webp$/);
    expect(body).toEqual(Buffer.from('processed'));
    expect(contentType).toBe('image/webp');
    expect(set).toHaveBeenCalledWith({ image: key });
    expect(result.image).toBe('/auth/avatar/user-1');
  });

  it('deletes the previous object when one existed', async () => {
    findFirst
      .mockResolvedValueOnce({ image: 'avatars/user-1/old.webp' })
      .mockResolvedValueOnce({
        id: 'user-1',
        name: 'A',
        email: 'a@b.c',
        image: 'avatars/user-1/new.webp',
        emailVerified: true,
        appUser: { type: 'consulee' },
      });

    await service.updateAvatar('user-1', file('image/webp'));

    expect(deleteObject).toHaveBeenCalledWith('avatars/user-1/old.webp');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run:

```bash
pnpm --filter backend exec jest auth.service -v
```

Expected: FAIL — `AuthService` constructor has only 3 params / `updateAvatar` is not a function (the current `updateProfile` stub throws).

- [ ] **Step 3: Update imports in `auth.service.ts`**

At the top of `apps/backend/src/auth/services/auth.service.ts`, replace the existing `MeResponseDto` import line (`import { MeResponseDto } from '../auth.dto';`) with helper + storage imports, and add `NotFoundException` to the `@nestjs/common` import block:

Change the `@nestjs/common` import (currently lines 1-8) to include `NotFoundException`:

```ts
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
```

Replace `import { MeResponseDto } from '../auth.dto';` with:

```ts
import { Readable } from 'node:stream';
import { StorageService } from '../../storage/storage.service';
import {
  assertValidImageMime,
  AVATAR_CONTENT_TYPE,
  buildAvatarKey,
  processAvatar,
} from './avatar.util';
```

- [ ] **Step 4: Inject `StorageService` in the constructor**

Replace the constructor (currently lines 35-39) with:

```ts
  constructor(
    @Inject(AUTH_INJECT_TOKEN) private readonly authConfig: AuthInstance,
    @Inject(DATABASE) private readonly db: AppDatabase,
    private readonly keysService: KeysService,
    private readonly storage: StorageService,
  ) {}
```

- [ ] **Step 5: Map the stored key to a path in `me()`**

In the `me()` method, replace the return block (currently lines 214-219, `const userType = user.appUser.type; return { ...user, image: user.image ?? undefined, type: userType };`) with:

```ts
      const userType = user.appUser.type;
      return {
        ...user,
        image: user.image ? `/auth/avatar/${user.id}` : undefined,
        type: userType,
      };
```

- [ ] **Step 6: Replace the `updateProfile` stub with `updateAvatar` + `getAvatar`**

Replace the stub (currently lines 234-236):

```ts
  updateProfile(id: string, body: any): Promise<MeResponseDto> {
    throw new Error('Method not implemented.');
  }
```

with:

```ts
  public async updateAvatar(
    userId: string,
    file: Express.Multer.File,
  ): Promise<MeResponse> {
    assertValidImageMime(file.mimetype);

    const existing = await this.db.query.users.findFirst({
      where: { id: userId },
      columns: { image: true },
    });

    const processed = await processAvatar(file.buffer);
    const key = buildAvatarKey(userId);

    try {
      await this.storage.putObject(key, processed, AVATAR_CONTENT_TYPE);
    } catch (error) {
      this.logger.error('Failed to upload avatar to storage', error);
      throw new InternalServerErrorException('Failed to store avatar');
    }

    await this.db.update(users).set({ image: key }).where(eq(users.id, userId));

    if (existing?.image && existing.image !== key) {
      await this.storage.deleteObject(existing.image);
    }

    return this.me(userId);
  }

  public async getAvatar(
    userId: string,
  ): Promise<{ body: Readable; contentType: string }> {
    const user = await this.db.query.users.findFirst({
      where: { id: userId },
      columns: { image: true },
    });

    if (!user?.image) {
      throw new NotFoundException('Avatar not found');
    }

    const object = await this.storage.getObject(user.image);
    return {
      body: object.body,
      contentType: object.contentType ?? AVATAR_CONTENT_TYPE,
    };
  }
```

- [ ] **Step 7: Add the drizzle `users` + `eq` imports**

`updateAvatar` uses `this.db.update(users)` and `eq`. Add these imports near the top of `auth.service.ts` (after the existing `DATABASE` import on line 19):

```ts
import { eq } from 'drizzle-orm';
import { users } from '../../database/schema';
```

Verify `apps/backend/src/database/schema/index.ts` re-exports `users` (it is imported from `./auth` in `relations.ts`, so the barrel should expose it). If the barrel does not export `users`, import directly: `import { users } from '../../database/schema/auth';`.

- [ ] **Step 8: Run test to verify it passes**

Run:

```bash
pnpm --filter backend exec jest auth.service -v
```

Expected: PASS (3 tests green).

- [ ] **Step 9: Commit**

```bash
git add apps/backend/src/auth/services/auth.service.ts apps/backend/src/auth/services/auth.service.spec.ts
git commit -m "feat(auth): add updateAvatar/getAvatar and map image to served path"
```

---

## Task 7: AuthController endpoints + wire StorageModule

**Files:**
- Modify: `apps/backend/src/auth/auth.controller.ts`
- Modify: `apps/backend/src/auth/auth.module.ts`

- [ ] **Step 1: Import StorageModule into AuthModule**

In `apps/backend/src/auth/auth.module.ts`, add the import at the top:

```ts
import { StorageModule } from '../storage/storage.module';
```

and add `StorageModule` to the `imports` array (currently `imports: [DatabaseModule]`):

```ts
  imports: [DatabaseModule, StorageModule],
```

- [ ] **Step 2: Add the two endpoints to `auth.controller.ts`**

In `apps/backend/src/auth/auth.controller.ts`, update the `@nestjs/common` import (currently lines 1-10) to add `Param`, `UploadedFile`, `UseInterceptors`:

```ts
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
```

Add these imports below the existing import block:

```ts
import { FileInterceptor } from '@nestjs/platform-express';
import { AVATAR_MAX_BYTES } from './services/avatar.util';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
```

Note: `Authenticated` and `CurrentUser` are likely already imported (lines 13-14). Do **not** duplicate — only add the ones missing (`FileInterceptor`, `AVATAR_MAX_BYTES`).

Add these two methods inside the `AuthController` class, after the `me()` method (after line 66):

```ts
  @Post('me/avatar')
  @Authenticated()
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: AVATAR_MAX_BYTES } }),
  )
  public async updateAvatar(
    @CurrentUser() user: User,
    @UploadedFile() file: Express.Multer.File,
  ): Promise<MeResponseDto> {
    return this.authService.updateAvatar(user.id, file);
  }

  @Get('avatar/:userId')
  @Authenticated()
  public async getAvatar(
    @Param('userId') userId: string,
    @Res() res: Response,
  ): Promise<void> {
    const { body, contentType } = await this.authService.getAvatar(userId);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    body.pipe(res);
  }
```

`Response` and `User` are already imported at the top of this file (lines 11-12). `MeResponseDto` is already imported (line 15).

- [ ] **Step 3: Typecheck the backend**

Run:

```bash
pnpm --filter backend exec tsc --noEmit
```

Expected: no errors. If `Express.Multer.File` is unresolved, confirm `@types/multer` installed (Task 1) — it augments the `Express` namespace globally.

- [ ] **Step 4: Run the full backend test suite**

Run:

```bash
pnpm --filter backend test
```

Expected: all specs from Tasks 4-6 PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/backend/src/auth/auth.controller.ts apps/backend/src/auth/auth.module.ts
git commit -m "feat(auth): expose POST me/avatar upload and GET avatar/:userId stream"
```

---

## Task 8: Manual integration smoke test (Docker)

No automated E2E harness exists in the repo; verify the full path once by hand.

**Files:** none (runtime verification).

- [ ] **Step 1: Bring up the stack**

Run:

```bash
docker compose up -d --build minio backend postgres valkey
```

Expected: `harbor-minio` reaches healthy (`docker compose ps` shows healthy).

- [ ] **Step 2: Confirm the bucket was auto-created**

Check backend logs for the `StorageService` init:

```bash
docker compose logs backend | grep -i bucket
```

Expected: either a "Bucket ... missing, creating it" line on first boot, or no error (bucket already exists on later boots).

- [ ] **Step 3: Verify via the app**

Log in through the app, open `/profile`, click the avatar, pick a PNG/JPEG. Confirm:
- Network tab shows `POST /auth/me/avatar` → 200.
- The avatar `<img>` now points at `/auth/avatar/<userId>` and renders the new image.
- In the MinIO console (`http://localhost:9001`, creds from `.env.docker`), the `avatars/<userId>/<uuid>.webp` object exists.

- [ ] **Step 4: Verify DB stores a key, not base64**

Run:

```bash
docker compose exec postgres psql -U harbor -d harbor -c "select id, image from users where image is not null limit 5;"
```

Expected: `image` column holds `avatars/<userId>/<uuid>.webp`, not a long base64/data-URI string.

---

## Task 9: Frontend — upload mutation + wire file input

**Files:**
- Modify: `apps/app/src/lib/queries/auth.ts`
- Modify: `apps/app/src/routes/_dashboard/profile/index.tsx`

- [ ] **Step 1: Add the upload mutation hook**

In `apps/app/src/lib/queries/auth.ts`, add at the end of the file. The upload is a plain browser `fetch` to `/auth/me/avatar` (proxied to the backend in dev via `vite.config.ts`, same as `auth()`), sending `FormData`:

```ts
async function uploadAvatar(file: File): Promise<void> {
	const form = new FormData();
	form.append("file", file);

	const response = await fetch("/auth/me/avatar", {
		method: "POST",
		credentials: "include",
		body: form
	});

	if (!response.ok) {
		let message = "Caricamento immagine fallito";
		try {
			const error = await response.json();
			if (error?.message) message = error.message;
		} catch {
			// risposta senza body JSON: mantieni il messaggio di default
		}
		throw new Error(message);
	}
}

export function useUpdateAvatar() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: uploadAvatar,
		mutationKey: ["update-avatar"],
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: meQuery().queryKey });
		}
	});
}
```

- [ ] **Step 2: Wire the file input `onChange` in the profile route**

In `apps/app/src/routes/_dashboard/profile/index.tsx`, import the hook and handle file selection. Replace the current import of `useRef` (line 6) and the component body.

Add to the imports at the top:

```ts
import { useUpdateAvatar } from "#/lib/queries/auth";
```

Inside `ProfileComponent`, after `const { session } = Route.useRouteContext();`, add:

```ts
	const updateAvatar = useUpdateAvatar();

	const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = ""; // allow re-selecting the same file
		if (!file) return;
		updateAvatar.mutate(file);
	};
```

Then update the hidden file input (currently line 24) to attach the handler and disable while uploading:

```tsx
					<input
						type="file"
						accept="image/*"
						className="hidden"
						ref={fileInputRef}
						onChange={handleFileChange}
						disabled={updateAvatar.isPending}
					/>
```

- [ ] **Step 3: Typecheck the frontend**

Run:

```bash
pnpm --filter app exec tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Manual check**

With the stack running (Task 8), reload `/profile`, select an image, confirm the avatar updates without a full page reload (react-query invalidation refetches `me`).

- [ ] **Step 5: Commit**

```bash
git add apps/app/src/lib/queries/auth.ts apps/app/src/routes/_dashboard/profile/index.tsx
git commit -m "feat(app): wire avatar upload from profile page"
```

---

## Self-Review

**Spec coverage:**
- MinIO service self-hosted, internal network → Task 3. ✅
- Env vars `S3_*` → Task 2. ✅
- StorageService wrapper (put/get/delete, ensureBucket) → Task 5. ✅
- `updateAvatar`: mime + size validation, sharp 512×512 webp, key gen, upload, DB update, old-key delete best-effort → Tasks 4 + 6. ✅ (size enforced by Multer `limits.fileSize` in Task 7 controller + `AVATAR_MAX_BYTES`.)
- `POST /auth/me/avatar` + `GET /auth/avatar/:userId` authenticated → Task 7. ✅
- DB stores key, `me()` returns `/auth/avatar/<userId>` → Task 6. ✅
- Contracts `image: z.string().optional()` unchanged (semantics only) → no task needed, consistent with spec. ✅
- Frontend wiring, `ImageProfile.tsx` unchanged → Task 9. ✅
- Error handling (400 bad mime, 500 upload fail, 404 missing) → Tasks 6-7. ✅
- No data migration → confirmed, no task. ✅
- Account-deletion MinIO cleanup = accepted gap → documented in spec, intentionally no task. ✅

**Placeholder scan:** No TBD/TODO; every code step shows full code. ✅

**Type consistency:** `StorageService` methods (`putObject(key, body, contentType)`, `getObject → { body, contentType }`, `deleteObject(key)`) match usage in `AuthService`. `updateAvatar(userId, file)` / `getAvatar(userId)` signatures match controller calls. `buildAvatarKey`/`processAvatar`/`assertValidImageMime`/`AVATAR_CONTENT_TYPE`/`AVATAR_MAX_BYTES` names consistent across Tasks 4, 6, 7. ✅
