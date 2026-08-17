import { InternalServerErrorException } from '@nestjs/common';
import { Readable } from 'node:stream';
import { AuthService } from './auth.service';

describe('AuthService.updateAvatar / getAvatar delegation', () => {
  const replaceAvatar = jest.fn();
  const getAvatarMock = jest.fn();
  const avatarService = {
    replaceAvatar,
    getAvatar: getAvatarMock,
  } as any;

  const findFirst = jest.fn();
  const db = {
    query: { users: { findFirst } },
  } as any;

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    // AuthService(authConfig, db, keysService, avatarService)
    service = new AuthService({} as any, db, {} as any, avatarService);
  });

  const file = (): Express.Multer.File =>
    ({ mimetype: 'image/png', buffer: Buffer.from('raw'), size: 10 }) as any;

  it('delegates updateAvatar to AvatarService.replaceAvatar and returns the MeResponse', async () => {
    replaceAvatar.mockResolvedValueOnce({ image: 'avatars/user-1/new.webp' });
    findFirst.mockResolvedValueOnce({
      id: 'user-1',
      name: 'A',
      email: 'a@b.c',
      image: 'avatars/user-1/new.webp',
      emailVerified: true,
      appUser: { type: 'consulee' },
    });

    const result = await service.updateAvatar('user-1', file());

    expect(replaceAvatar).toHaveBeenCalledWith('user-1', expect.anything());
    expect(result.image).toBe('/auth/avatar/user-1');
  });

  it('propagates errors from AvatarService.replaceAvatar', async () => {
    replaceAvatar.mockRejectedValueOnce(
      new InternalServerErrorException('Failed to update avatar'),
    );

    await expect(service.updateAvatar('user-1', file())).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });

  it('delegates getAvatar to AvatarService.getAvatar', async () => {
    const body = Readable.from(['data']);
    getAvatarMock.mockResolvedValueOnce({ body, contentType: 'image/webp' });

    const result = await service.getAvatar('user-1');

    expect(getAvatarMock).toHaveBeenCalledWith('user-1');
    expect(result).toEqual({ body, contentType: 'image/webp' });
  });
});
