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
