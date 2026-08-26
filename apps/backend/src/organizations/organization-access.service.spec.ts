import { ConflictException, ForbiddenException } from '@nestjs/common';
import { OrganizationAccessService } from './organization-access.service';

import type { OrganizationRole } from '@repo/contracts';

describe('OrganizationAccessService.requireCanManageRole', () => {
  const service = new OrganizationAccessService({} as any);

  const manages = (actor: OrganizationRole, target: OrganizationRole) => () =>
    service.requireCanManageRole(actor, target);

  it('allows an actor to manage a role below their own', () => {
    expect(manages('owner', 'admin')).not.toThrow();
    expect(manages('admin', 'member')).not.toThrow();
    expect(manages('member', 'client')).not.toThrow();
  });

  it('allows an actor to manage a peer of equal rank', () => {
    expect(manages('admin', 'admin')).not.toThrow();
    expect(manages('owner', 'owner')).not.toThrow();
  });

  it('forbids an actor from managing a role above their own', () => {
    expect(manages('admin', 'owner')).toThrow(ForbiddenException);
    expect(manages('member', 'admin')).toThrow(ForbiddenException);
    expect(manages('client', 'member')).toThrow(ForbiddenException);
  });
});

describe('OrganizationAccessService.addOrganizationMember', () => {
  const returning = jest.fn();
  const values = jest.fn(() => ({ returning }));
  const insert = jest.fn(() => ({ values }));
  const db = { insert } as any;

  let service: OrganizationAccessService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new OrganizationAccessService(db);
  });

  const uniqueViolation = () =>
    Object.assign(new Error('duplicate'), { code: '23505' });

  it('inserts the membership and returns the created row', async () => {
    const member = {
      organizationId: 'org-1',
      userId: 'user-1',
      role: 'member',
    };
    returning.mockResolvedValueOnce([member]);

    const result = await service.addOrganizationMember(
      'org-1',
      'user-1',
      'member',
    );

    expect(values).toHaveBeenCalledWith({
      organizationId: 'org-1',
      userId: 'user-1',
      role: 'member',
    });
    expect(result).toBe(member);
  });

  it('translates a unique violation into ConflictException', async () => {
    returning.mockRejectedValueOnce(uniqueViolation());

    await expect(
      service.addOrganizationMember('org-1', 'user-1', 'member'),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rethrows any other database failure untouched', async () => {
    const failure = new Error('connection lost');
    returning.mockRejectedValueOnce(failure);

    await expect(
      service.addOrganizationMember('org-1', 'user-1', 'member'),
    ).rejects.toBe(failure);
  });

  it('writes through the caller transaction when one is passed', async () => {
    const txReturning = jest.fn().mockResolvedValueOnce([{ userId: 'user-1' }]);
    const txValues = jest.fn(() => ({ returning: txReturning }));
    const tx = { insert: jest.fn(() => ({ values: txValues })) } as any;

    await service.addOrganizationMember('org-1', 'user-1', 'owner', tx);

    expect(tx.insert).toHaveBeenCalledTimes(1);
    expect(insert).not.toHaveBeenCalled();
  });
});
