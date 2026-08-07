import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DATABASE } from '../database/provider';
import { organizationMembers, organizations } from '../database/schema';
import type { AppDatabase } from '../database/types';
import type { OrganizationRole } from '@repo/contracts';

export type OrgLookup =
  | { by: 'id'; value: string }
  | { by: 'slug'; value: string };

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
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  public async requireOrganization(lookup: OrgLookup): Promise<Organization> {
    const organization = await this.db.query.organizations.findFirst({
      where:
        lookup.by === 'id' ? { id: lookup.value } : { slug: lookup.value },
    });

    if (!organization) throw new NotFoundException('Organization not found');
    return organization;
  }

  public async requireMembership(
    lookup: OrgLookup,
    userId: string,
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
      throw new ForbiddenException(
        'User is not a member of this organization',
      );
    }

    return {
      organization: result[0].organizations,
      membership: result[0].organization_members,
    };
  }

  public async requireMinimumRole(
    lookup: OrgLookup,
    userId: string,
    minimumRole: OrganizationRole,
  ): Promise<{ organization: Organization; membership: OrganizationMember }> {
    const { organization, membership } = await this.requireMembership(
      lookup,
      userId,
    );

    if (ROLE_RANK[membership.role] < ROLE_RANK[minimumRole]) {
      throw new ForbiddenException('Insufficient role for this operation');
    }

    return { organization, membership };
  }
}
