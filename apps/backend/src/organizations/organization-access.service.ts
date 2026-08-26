import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { isUniqueViolation } from '../../common/utils/db-error';
import { ObfuscatedLogger } from '../../common/loggers/obfuscated-logger.service';
import { DATABASE } from '../database/provider';
import { organizationMembers, organizations } from '../database/schema';
import type { AppDatabase } from '../database/types';
import type { OrganizationRole } from '@repo/contracts';

type Organization = typeof organizations.$inferSelect;
type OrganizationMember = typeof organizationMembers.$inferSelect;

const ROLE_RANK: Record<OrganizationRole, number> = {
  client: 0,
  member: 1,
  admin: 2,
  owner: 3,
};

@Injectable()
export class OrganizationAccessService {
  private readonly logger = new ObfuscatedLogger(
    OrganizationAccessService.name,
  );

  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  public async requireMinimumRoleBySlug(
    slug: string,
    userId: string,
    minimumRole: OrganizationRole,
  ): Promise<{ organization: Organization; membership: OrganizationMember }> {
    const { organization, membership } = await this.requireMembership(
      eq(organizations.slug, slug),
      { slug },
      userId,
    );
    this.enforceMinimumRole(membership.role, minimumRole);
    return { organization, membership };
  }

  public async requireMinimumRoleById(
    orgId: string,
    userId: string,
    minimumRole: OrganizationRole,
  ): Promise<{ organization: Organization; membership: OrganizationMember }> {
    const { organization, membership } = await this.requireMembership(
      eq(organizations.id, orgId),
      { id: orgId },
      userId,
    );
    this.enforceMinimumRole(membership.role, minimumRole);
    return { organization, membership };
  }

  /**
   * A member may only act on roles at or below their own rank, so an admin
   * can neither remove an owner nor promote anyone to owner.
   */
  public requireCanManageRole(
    actorRole: OrganizationRole,
    targetRole: OrganizationRole,
  ): void {
    if (ROLE_RANK[actorRole] < ROLE_RANK[targetRole]) {
      throw new ForbiddenException(
        `A ${actorRole} cannot manage a ${targetRole}`,
      );
    }
  }

  public async addOrganizationMember(
    orgId: string,
    userId: string,
    role: OrganizationRole,
    tx?: AppDatabase,
  ): Promise<OrganizationMember> {
    const db = tx ?? this.db;

    try {
      const [member] = await db
        .insert(organizationMembers)
        .values({
          organizationId: orgId,
          userId,
          role,
        })
        .returning();

      return member;
    } catch (error) {
      this.logger.error('Failed to add organization member', {
        organizationId: orgId,
        targetUserId: userId,
        role,
        error,
      });

      if (isUniqueViolation(error)) {
        throw new ConflictException('User is already a member of organization');
      }

      throw error;
    }
  }

  private async requireMembership(
    orgWhere: ReturnType<typeof eq>,
    orgLookup: { id: string } | { slug: string },
    userId: string,
  ): Promise<{ organization: Organization; membership: OrganizationMember }> {
    const result = await this.db
      .select()
      .from(organizationMembers)
      .innerJoin(
        organizations,
        eq(organizationMembers.organizationId, organizations.id),
      )
      .where(and(eq(organizationMembers.userId, userId), orgWhere))
      .limit(1);

    if (!result[0]) {
      const orgExists = await this.db.query.organizations.findFirst({
        where: orgLookup,
        columns: { id: true },
      });
      if (!orgExists) throw new NotFoundException('Organization not found');
      throw new ForbiddenException('User is not a member of this organization');
    }

    return {
      organization: result[0].organizations,
      membership: result[0].organization_members,
    };
  }

  private enforceMinimumRole(
    actualRole: OrganizationRole,
    minimumRole: OrganizationRole,
  ): void {
    if (ROLE_RANK[actualRole] < ROLE_RANK[minimumRole]) {
      throw new ForbiddenException('Insufficient role for this operation');
    }
  }
}
