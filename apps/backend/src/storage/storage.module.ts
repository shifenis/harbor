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
