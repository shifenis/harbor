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

type OrgLookup = { by: 'id'; value: string } | { by: 'slug'; value: string };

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

  public async findOne(lookup: OrgLookup, userId: string) {
    const { organization } = await this.requireMinimumRole(
      lookup,
      userId,
      'member',
    );
    return organization;
  }

  public async findMembers(lookup: OrgLookup, userId: string) {
    const { organization } = await this.requireMinimumRole(
      lookup,
      userId,
      'member',
    );
    return this.db.query.organizationMembers.findMany({
      where: { organizationId: organization.id },
      with: { user: { columns: { id: true, name: true, email: true } } },
    });
  }

  public async update(
    lookup: OrgLookup,
    userId: string,
    dto: UpdateOrganizationInput,
  ) {
    const { organization } = await this.requireMinimumRole(
      lookup,
      userId,
      'admin',
    );

    const nextName = dto.name?.trim();
    const nextSlug = dto.slug ? this.buildSlug(dto.slug) : undefined;

    if (!nextName && !nextSlug) {
      throw new BadRequestException('At least one field is required to update');
    }

    if (nextSlug) {
      const slugCollision = await this.db.query.organizations.findFirst({
        where: { slug: nextSlug },
        columns: { id: true },
      });
      if (slugCollision && slugCollision.id !== organization.id) {
        throw new ConflictException('Organization slug already exists');
      }
    }

    const [updated] = await this.db
      .update(organizations)
      .set({
        ...(nextName ? { name: nextName } : {}),
        ...(nextSlug ? { slug: nextSlug } : {}),
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, organization.id))
      .returning();

    if (!updated) throw new NotFoundException('Organization not found');
    return updated;
  }

  public async delete(lookup: OrgLookup, userId: string) {
    const { organization } = await this.requireMinimumRole(
      lookup,
      userId,
      'owner',
    );

    const [deletedOrganization] = await this.db
      .delete(organizations)
      .where(eq(organizations.id, organization.id))
      .returning();

    if (!deletedOrganization) {
      throw new NotFoundException('Organization not found');
    }

    return deletedOrganization;
  }

  public async addMember(
    lookup: OrgLookup,
    actorId: string,
    dto: AddMemberInput,
  ) {
    const { organization } = await this.requireMinimumRole(
      lookup,
      actorId,
      'admin',
    );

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
        organizationId: organization.id,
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
          organizationId: organization.id,
          userId: dto.userId,
          role: dto.role,
        })
        .returning();

      return member;
    } catch (error) {
      this.logger.error('Failed to add organization member', {
        organizationId: organization.id,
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
    lookup: OrgLookup,
    actorId: string,
    targetUserId: string,
  ) {
    const { organization, membership: actorMembership } = await this.requireMinimumRole(
      lookup,
      actorId,
      'admin',
    );

    const targetMembership = await this.db.query.organizationMembers.findFirst({
      where: {
        organizationId: organization.id,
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
          eq(organizationMembers.organizationId, organization.id),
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
    lookup: OrgLookup,
    actorId: string,
    targetUserId: string,
    role: OrganizationRole,
  ) {
    const { organization } = await this.requireMinimumRole(
      lookup,
      actorId,
      'admin',
    );

    const targetMembership = await this.db.query.organizationMembers.findFirst({
      where: {
        organizationId: organization.id,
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
          eq(organizationMembers.organizationId, organization.id),
          eq(organizationMembers.userId, targetUserId),
        ),
      )
      .returning();

    if (!updatedMember) {
      throw new NotFoundException('Organization member not found');
    }

    return updatedMember;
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

  private async resolveOrganization(lookup: OrgLookup): Promise<Organization> {
    const organization = await this.db.query.organizations.findFirst({
      where: lookup.by === 'id' ? { id: lookup.value } : { slug: lookup.value },
    });

    if (!organization) throw new NotFoundException('Organization not found');
    return organization;
  }

  private async requireMinimumRole(
    lookup: OrgLookup,
    userId: string,
    minimumRole: OrganizationRole,
  ): Promise<{ organization: Organization; membership: OrganizationMember }> {
    const result = await this.db
      .select()
      .from(organizationMembers)
      .innerJoin(
        organizations,
        eq(organizationMembers.organizationId, organizations.id),
      )
      .where(
        and(
          eq(organizationMembers.userId, userId),
          lookup.by === 'id'
            ? eq(organizations.id, lookup.value)
            : eq(organizations.slug, lookup.value),
        ),
      )
      .limit(1);

    if (!result[0]) {
      const orgExists = await this.db.query.organizations.findFirst({
        where:
          lookup.by === 'id' ? { id: lookup.value } : { slug: lookup.value },
        columns: { id: true },
      });
      if (!orgExists) throw new NotFoundException('Organization not found');
      throw new ForbiddenException('User is not a member of this organization');
    }

    const { organization_members: membership, organizations: organization } =
      result[0];

    if (ROLE_RANK[membership.role] < ROLE_RANK[minimumRole]) {
      throw new ForbiddenException('Insufficient role for this operation');
    }

    return { organization, membership };
  }
}
