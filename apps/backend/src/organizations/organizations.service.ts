import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { ObfuscatedLogger } from '../../common/loggers/obfuscated-logger.service';
import { DATABASE } from '../database/provider';
import { organizationMembers, organizations } from '../database/schema';

import type { AppDatabase } from '../database/types';
import type {
  AddMemberDto as AddMemberInput,
  CreateOrganizationDto as CreateOrganizationInput,
  OrganizationRole,
  UpdateOrganizationDto as UpdateOrganizationInput,
} from '@repo/contracts';

type Organization = typeof organizations.$inferSelect;
type OrganizationMember = typeof organizationMembers.$inferSelect;

const ROLE_RANK: Record<OrganizationRole, number> = {
  client: 0,
  member: 1,
  admin: 2,
  owner: 3,
};

@Injectable()
export class OrganizationsService {
  private readonly logger = new ObfuscatedLogger(OrganizationsService.name);

  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  public async create(userId: string, dto: CreateOrganizationInput) {
    const slug = this.buildSlug(dto.name, dto.slug);

    const existingBySlug = await this.db.query.organizations.findFirst({
      where: {
        slug,
      },
      columns: {
        id: true,
      },
    });

    if (existingBySlug) {
      throw new ConflictException('Organization slug already exists');
    }

    try {
      const organization = await this.db.transaction(async (tx) => {
        const [createdOrganization] = await tx
          .insert(organizations)
          .values({
            name: dto.name,
            slug,
          })
          .returning();

        if (!createdOrganization) {
          throw new BadRequestException('Failed to create organization');
        }

        await tx.insert(organizationMembers).values({
          organizationId: createdOrganization.id,
          userId,
          role: 'owner',
        });

        return createdOrganization;
      });

      return organization;
    } catch (error) {
      this.logger.error('Failed to create organization', {
        userId,
        slug,
        error,
      });

      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Organization slug already exists');
      }

      throw error;
    }
  }

  public async findAllForUser(userId: string) {
    const memberships = await this.db.query.organizationMembers.findMany({
      where: {
        userId,
      },
      with: {
        organization: true,
      },
    });

    return memberships
      .map((membership) => ({
        ...membership.organization,
        role: membership.role,
      }))
      .sort((left, right) => (left.name ?? '').localeCompare(right.name ?? ''));
  }

  public async findOneById(organizationId: string, userId: string) {
    await this.requireMinimumRole(organizationId, userId, 'member');

    const organization = await this.db.query.organizations.findFirst({
      where: {
        id: organizationId,
      },
      with: {
        members: {
          columns: {
            organizationId: true,
            userId: true,
            role: true,
            createdAt: true,
          },
          with: {
            user: {
              columns: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return organization;
  }

  public async update(
    organizationId: string,
    userId: string,
    dto: UpdateOrganizationInput,
  ) {
    await this.requireMinimumRole(organizationId, userId, 'admin');

    const nextName = dto.name?.trim();
    const nextSlug = dto.slug ? this.buildSlug(dto.slug) : undefined;

    if (!nextName && !nextSlug) {
      throw new BadRequestException('At least one field is required to update');
    }

    if (nextSlug) {
      const slugCollision = await this.db.query.organizations.findFirst({
        where: {
          slug: nextSlug,
        },
        columns: {
          id: true,
        },
      });

      if (slugCollision && slugCollision.id !== organizationId) {
        throw new ConflictException('Organization slug already exists');
      }
    }

    const [updatedOrganization] = await this.db
      .update(organizations)
      .set({
        ...(nextName ? { name: nextName } : {}),
        ...(nextSlug ? { slug: nextSlug } : {}),
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, organizationId))
      .returning();

    if (!updatedOrganization) {
      throw new NotFoundException('Organization not found');
    }

    return updatedOrganization;
  }

  public async delete(organizationId: string, userId: string) {
    await this.requireMinimumRole(organizationId, userId, 'owner');

    const [deletedOrganization] = await this.db
      .delete(organizations)
      .where(eq(organizations.id, organizationId))
      .returning();

    if (!deletedOrganization) {
      throw new NotFoundException('Organization not found');
    }

    return deletedOrganization;
  }

  public async addMember(
    organizationId: string,
    actorId: string,
    dto: AddMemberInput,
  ) {
    await this.requireMinimumRole(organizationId, actorId, 'admin');

    const userExists = await this.db.query.users.findFirst({
      where: {
        id: dto.userId,
      },
      columns: {
        id: true,
      },
    });

    if (!userExists) {
      throw new NotFoundException('User not found');
    }

    const existingMember = await this.db.query.organizationMembers.findFirst({
      where: {
        organizationId,
        userId: dto.userId,
      },
      columns: {
        userId: true,
      },
    });

    if (existingMember) {
      throw new ConflictException('User is already a member of organization');
    }

    try {
      const [member] = await this.db
        .insert(organizationMembers)
        .values({
          organizationId,
          userId: dto.userId,
          role: dto.role,
        })
        .returning();

      return member;
    } catch (error) {
      this.logger.error('Failed to add organization member', {
        organizationId,
        actorId,
        targetUserId: dto.userId,
        role: dto.role,
        error,
      });

      if (this.isUniqueViolation(error)) {
        throw new ConflictException('User is already a member of organization');
      }

      throw error;
    }
  }

  public async removeMember(
    organizationId: string,
    actorId: string,
    targetUserId: string,
  ) {
    const actorMembership = await this.requireMinimumRole(
      organizationId,
      actorId,
      'admin',
    );

    const targetMembership = await this.db.query.organizationMembers.findFirst({
      where: {
        organizationId,
        userId: targetUserId,
      },
    });

    if (!targetMembership) {
      throw new NotFoundException('Organization member not found');
    }

    if (targetMembership.role === 'owner' && actorMembership.role !== 'owner') {
      throw new ForbiddenException('Only owner can remove an owner');
    }

    const [deletedMember] = await this.db
      .delete(organizationMembers)
      .where(
        and(
          eq(organizationMembers.organizationId, organizationId),
          eq(organizationMembers.userId, targetUserId),
        ),
      )
      .returning();

    if (!deletedMember) {
      throw new NotFoundException('Organization member not found');
    }

    return deletedMember;
  }

  public async updateMemberRole(
    organizationId: string,
    actorId: string,
    targetUserId: string,
    role: OrganizationRole,
  ) {
    await this.requireMinimumRole(organizationId, actorId, 'owner');

    const targetMembership = await this.db.query.organizationMembers.findFirst({
      where: {
        organizationId,
        userId: targetUserId,
      },
      columns: {
        organizationId: true,
        userId: true,
      },
    });

    if (!targetMembership) {
      throw new NotFoundException('Organization member not found');
    }

    const [updatedMember] = await this.db
      .update(organizationMembers)
      .set({
        role,
      })
      .where(
        and(
          eq(organizationMembers.organizationId, organizationId),
          eq(organizationMembers.userId, targetUserId),
        ),
      )
      .returning();

    if (!updatedMember) {
      throw new NotFoundException('Organization member not found');
    }

    return updatedMember;
  }

  private async requireMinimumRole(
    organizationId: string,
    userId: string,
    minimumRole: OrganizationRole,
  ): Promise<OrganizationMember> {
    // Una sola query: se l'org non esiste, membership è null → NotFoundException
    const membership = await this.db.query.organizationMembers.findFirst({
      where: { organizationId, userId },
    });

    if (!membership) {
      // Distingui org non esistente da utente non membro
      const orgExists = await this.db.query.organizations.findFirst({
        where: { id: organizationId },
        columns: { id: true },
      });

      if (!orgExists) throw new NotFoundException('Organization not found');
      throw new ForbiddenException('User is not a member of this organization');
    }

    if (ROLE_RANK[membership.role] < ROLE_RANK[minimumRole]) {
      throw new ForbiddenException('Insufficient role for this operation');
    }

    return membership;
  }

  private async ensureOrganizationExists(
    organizationId: string,
  ): Promise<Organization> {
    const organization = await this.db.query.organizations.findFirst({
      where: {
        id: organizationId,
      },
    });

    if (!organization) {
      throw new NotFoundException('Organization not found');
    }

    return organization;
  }

  private buildSlug(name: string, maybeSlug?: string): string {
    const rawSlug = maybeSlug?.trim() || name.trim();
    const slug = rawSlug
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');

    if (slug.length < 2) {
      throw new BadRequestException('Slug must be at least 2 characters long');
    }

    return slug;
  }

  private isUniqueViolation(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) {
      return false;
    }

    if (!('code' in error)) {
      return false;
    }

    const code = error.code;
    return typeof code === 'string' && code === '23505';
  }
}
