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
  if (
    !ALLOWED_AVATAR_MIME.includes(mime as (typeof ALLOWED_AVATAR_MIME)[number])
  ) {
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
