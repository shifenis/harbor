/// <reference types="multer" />
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { Readable } from 'node:stream';
import { ObfuscatedLogger } from '../../../common/loggers/obfuscated-logger.service';
import { users } from '../../database/schema';
import { DATABASE } from '../../database/provider';
import { type AppDatabase } from '../../database/types';
import { StorageService } from '../../storage/storage.service';
import {
  assertValidImageMime,
  AVATAR_CONTENT_TYPE,
  buildAvatarKey,
  processAvatar,
} from './avatar.util';

@Injectable()
export class AvatarService {
  private readonly logger = new ObfuscatedLogger(AvatarService.name);

  constructor(
    @Inject(DATABASE) private readonly db: AppDatabase,
    private readonly storage: StorageService,
  ) {}

  public async replaceAvatar(
    userId: string,
    file: Express.Multer.File,
  ): Promise<{ image: string }> {
    assertValidImageMime(file.mimetype);

    let existing: { image: string | null } | undefined;
    try {
      existing = await this.db.query.users.findFirst({
        where: { id: userId },
        columns: { image: true },
      });
    } catch (error) {
      this.logger.error('Failed to read current avatar', error);
      throw new InternalServerErrorException('Failed to update avatar');
    }

    let processed: Buffer;
    try {
      processed = await processAvatar(file.buffer);
    } catch (error) {
      this.logger.error('Failed to process avatar image', error);
      throw new BadRequestException('Invalid or corrupted image file');
    }

    const key = buildAvatarKey(userId);

    try {
      await this.storage.putObject(key, processed, AVATAR_CONTENT_TYPE);
    } catch (error) {
      this.logger.error('Failed to upload avatar to storage', error);
      throw new InternalServerErrorException('Failed to store avatar');
    }

    try {
      await this.db
        .update(users)
        .set({ image: key })
        .where(eq(users.id, userId));
    } catch (error) {
      this.logger.error('Failed to persist avatar key', error);
      // The new object was already uploaded but never persisted to the DB,
      // so it would otherwise leak forever. Best-effort cleanup: don't let a
      // failure here mask the original error.
      try {
        await this.storage.deleteObject(key);
      } catch (cleanupError) {
        this.logger.error(
          'Failed to clean up orphaned avatar object after DB failure',
          cleanupError,
        );
      }
      throw new InternalServerErrorException('Failed to update avatar');
    }

    if (existing?.image && existing.image !== key) {
      await this.storage.deleteObject(existing.image);
    }

    return { image: key };
  }

  public async getAvatar(
    userId: string,
  ): Promise<{ body: Readable; contentType: string }> {
    let user: { image: string | null } | undefined;
    try {
      user = await this.db.query.users.findFirst({
        where: { id: userId },
        columns: { image: true },
      });
    } catch (error) {
      this.logger.error('Failed to read avatar key', error);
      throw new InternalServerErrorException('Failed to retrieve avatar');
    }

    if (!user?.image) {
      throw new NotFoundException('Avatar not found');
    }

    try {
      const object = await this.storage.getObject(user.image);
      return {
        body: object.body,
        contentType: object.contentType ?? AVATAR_CONTENT_TYPE,
      };
    } catch (error) {
      if ((error as { name?: string }).name === 'NoSuchKey') {
        this.logger.error('Avatar key present in DB but missing in storage', {
          userId,
          key: user.image,
        });
        throw new NotFoundException('Avatar not found');
      }
      this.logger.error('Failed to fetch avatar from storage', error);
      throw new InternalServerErrorException('Failed to retrieve avatar');
    }
  }
}
