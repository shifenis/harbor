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
  // Imported lazily (rather than as a top-level import) so that loading this
  // module for tests doesn't drag in `@repo/env/server`, which pulls in the
  // ESM-only `@t3-oss/env-core` package that ts-jest's default config can't
  // transform (`node_modules` is untransformed by default).
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- see comment above
  const { backendEnv } = require('@repo/env/server') as typeof import('@repo/env/server');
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
