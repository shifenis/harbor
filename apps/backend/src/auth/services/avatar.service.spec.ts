import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Readable } from 'node:stream';
import * as avatarUtil from './avatar.util';
import { AvatarService } from './avatar.service';

describe('AvatarService.replaceAvatar', () => {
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

  let service: AvatarService;

  beforeEach(() => {
    jest.clearAllMocks();
    set.mockReturnValue({ where });
    where.mockResolvedValue(undefined);
    service = new AvatarService(db, storage);
    jest
      .spyOn(avatarUtil, 'processAvatar')
      .mockResolvedValue(Buffer.from('processed'));
  });

  const file = (mime: string): Express.Multer.File =>
    ({ mimetype: mime, buffer: Buffer.from('raw'), size: 10 }) as any;

  it('rejects a non-image mime type', async () => {
    await expect(
      service.replaceAvatar('user-1', file('application/pdf')),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(putObject).not.toHaveBeenCalled();
  });

  it('processes, uploads, and persists the new key', async () => {
    findFirst.mockResolvedValueOnce({ image: null }); // pre-read old key

    const result = await service.replaceAvatar('user-1', file('image/png'));

    expect(avatarUtil.processAvatar).toHaveBeenCalledTimes(1);
    expect(putObject).toHaveBeenCalledTimes(1);
    const [key, body, contentType] = putObject.mock.calls[0];
    expect(key).toMatch(/^avatars\/user-1\/.+\.webp$/);
    expect(body).toEqual(Buffer.from('processed'));
    expect(contentType).toBe('image/webp');
    expect(set).toHaveBeenCalledWith({ image: key });
    expect(result.image).toBe(key);
  });

  it('deletes the previous object when one existed', async () => {
    findFirst.mockResolvedValueOnce({ image: 'avatars/user-1/old.webp' });

    await service.replaceAvatar('user-1', file('image/webp'));

    expect(deleteObject).toHaveBeenCalledWith('avatars/user-1/old.webp');
  });

  it('wraps a storage upload failure in InternalServerErrorException', async () => {
    findFirst.mockResolvedValueOnce({ image: null });
    putObject.mockRejectedValueOnce(new Error('boom'));

    await expect(
      service.replaceAvatar('user-1', file('image/png')),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(set).not.toHaveBeenCalled();
  });

  it('cleans up the orphaned S3 object when the DB persist fails after a successful upload', async () => {
    findFirst.mockResolvedValueOnce({ image: null });
    where.mockRejectedValueOnce(new Error('boom'));

    await expect(
      service.replaceAvatar('user-1', file('image/png')),
    ).rejects.toBeInstanceOf(InternalServerErrorException);

    expect(putObject).toHaveBeenCalledTimes(1);
    const [uploadedKey] = putObject.mock.calls[0];
    expect(deleteObject).toHaveBeenCalledWith(uploadedKey);
  });

  it('still throws the original error when cleanup itself fails', async () => {
    findFirst.mockResolvedValueOnce({ image: null });
    where.mockRejectedValueOnce(new Error('boom'));
    deleteObject.mockRejectedValueOnce(new Error('cleanup failed'));

    await expect(
      service.replaceAvatar('user-1', file('image/png')),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});

describe('AvatarService.getAvatar', () => {
  const putObject = jest.fn();
  const deleteObject = jest.fn();
  const getObject = jest.fn();
  const storage = { putObject, deleteObject, getObject } as any;

  const findFirst = jest.fn();
  const db = {
    query: { users: { findFirst } },
  } as any;

  let service: AvatarService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AvatarService(db, storage);
  });

  it('throws NotFoundException when the user has no avatar', async () => {
    findFirst.mockResolvedValueOnce({ image: null });

    await expect(service.getAvatar('user-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(getObject).not.toHaveBeenCalled();
  });

  it('returns the stored object body and content type', async () => {
    findFirst.mockResolvedValueOnce({ image: 'avatars/user-1/a.webp' });
    const body = Readable.from(['data']);
    getObject.mockResolvedValueOnce({ body, contentType: 'image/webp' });

    const result = await service.getAvatar('user-1');

    expect(getObject).toHaveBeenCalledWith('avatars/user-1/a.webp');
    expect(result).toEqual({ body, contentType: 'image/webp' });
  });

  it('maps a missing storage object to NotFoundException', async () => {
    findFirst.mockResolvedValueOnce({ image: 'avatars/user-1/a.webp' });
    const error = new Error('not found');
    error.name = 'NoSuchKey';
    getObject.mockRejectedValueOnce(error);

    await expect(service.getAvatar('user-1')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('wraps other storage failures in InternalServerErrorException', async () => {
    findFirst.mockResolvedValueOnce({ image: 'avatars/user-1/a.webp' });
    getObject.mockRejectedValueOnce(new Error('boom'));

    await expect(service.getAvatar('user-1')).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
