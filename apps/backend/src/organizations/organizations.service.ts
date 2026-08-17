import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, asc, eq, sql } from 'drizzle-orm';
import { isUniqueViolation } from '../../common/utils/db-error';
import { ObfuscatedLogger } from '../../common/loggers/obfuscated-logger.service';
import { DATABASE } from '../database/provider';
import { organizationMembers, organizations, users } from '../database/schema';
import { OrganizationAccessService } from './organization-access.service';

import type { AppDatabase } from '../database/types';
import type {
  AddMemberDto as AddMemberInput,
  CreateOrganizationDto as CreateOrganizationInput,
  OrganizationRole,
  UpdateOrganizationDto as UpdateOrganizationInput,
} from '@repo/contracts';

type Organization = typeof organizations.$inferSelect;

@Injectable()
export class OrganizationsService {
  private readonly logger = new ObfuscatedLogger(OrganizationsService.name);

  constructor(
    @Inject(DATABASE) private readonly db: AppDatabase,
    private readonly organizationAccess: OrganizationAccessService,
  ) {}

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

        await this.organizationAccess.addOrganizationMember(
          createdOrganization.id,
          userId,
          'owner',
          tx,
        );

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

      if (isUniqueViolation(error)) {
        throw new ConflictException('Organization slug already exists');
      }

      throw error;
    }
  }

  public async findAllForUser(userId: string) {
    const rows = await this.db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        // status: organizations.status,
        createdAt: organizations.createdAt,
        updatedAt: organizations.updatedAt,
        role: organizationMembers.role,
      })
      .from(organizationMembers)
      .innerJoin(
        organizations,
        eq(organizationMembers.organizationId, organizations.id),
      )
      .where(eq(organizationMembers.userId, userId))
      .orderBy(asc(organizations.name))
      .catch((error) => {
        this.logger.error('Failed to fetch organizations for user', {
          userId,
          error,
        });
        throw error;
      });

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      // status: row.status,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      role: row.role,
    }));
  }

  public async findOne(slug: string, userId: string) {
    const { organization } =
      await this.organizationAccess.requireMinimumRoleBySlug(
        slug,
        userId,
        'member',
      );
    return this.toOrganizationResponse(organization);
  }

  public async findMembers(slug: string, userId: string) {
    const { organization } =
      await this.organizationAccess.requireMinimumRoleBySlug(
        slug,
        userId,
        'member',
      );
    const members = await this.db
      .select({
        userId: users.id,
        name: users.name,
        role: organizationMembers.role,
        createdAt: sql<string>`to_char(organization_members.created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')`,
      })
      .from(organizationMembers)
      .innerJoin(users, eq(organizationMembers.userId, users.id))
      .where(eq(organizationMembers.organizationId, organization.id));

    return members;
  }

  public async update(
    slug: string,
    userId: string,
    dto: UpdateOrganizationInput,
  ) {
    const { organization } =
      await this.organizationAccess.requireMinimumRoleBySlug(
        slug,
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

  public async delete(slug: string, userId: string) {
    const { organization } =
      await this.organizationAccess.requireMinimumRoleBySlug(
        slug,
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

  public async addMember(slug: string, actorId: string, dto: AddMemberInput) {
    const { organization, membership: actorMembership } =
      await this.organizationAccess.requireMinimumRoleBySlug(
        slug,
        actorId,
        'admin',
      );

    this.organizationAccess.requireCanManageRole(
      actorMembership.role,
      dto.role,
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

    return this.organizationAccess.addOrganizationMember(
      organization.id,
      dto.userId,
      dto.role,
    );
  }

  public async removeMember(
    slug: string,
    actorId: string,
    targetUserId: string,
  ) {
    const { organization, membership: actorMembership } =
      await this.organizationAccess.requireMinimumRoleBySlug(
        slug,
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

    this.organizationAccess.requireCanManageRole(
      actorMembership.role,
      targetMembership.role,
    );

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
    slug: string,
    actorId: string,
    targetUserId: string,
    role: OrganizationRole,
  ) {
    const { organization, membership: actorMembership } =
      await this.organizationAccess.requireMinimumRoleBySlug(
        slug,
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
        role: true,
      },
    });

    if (!targetMembership) {
      throw new NotFoundException('Organization member not found');
    }

    this.organizationAccess.requireCanManageRole(
      actorMembership.role,
      targetMembership.role,
    );
    this.organizationAccess.requireCanManageRole(actorMembership.role, role);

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

  private toOrganizationResponse = (organization: Organization) => ({
    id: organization.id,
    name: organization.name,
    slug: organization.slug,
    createdAt: organization.createdAt.toISOString(),
    updatedAt: organization.updatedAt.toISOString(),
  });
}
