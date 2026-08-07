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
