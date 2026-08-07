import {
  BadRequestException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { DATABASE } from '../database/provider';
import { type AppDatabase } from '../database/types';
import * as crypto from 'crypto';
import { InviteDto, RegisterInviteDto, ValidateInviteDto } from './dtos/invite.dto';
import { organizationInvites } from '../database/schema/organization-invites';
import { organizationMembers } from '../database/schema/organization';
import { AuthUser } from '../../common/decorators/current-user.decorator';
import { OrganizationAccessService } from '../organizations/organization-access.service';
import { AuthService } from '../auth/services/auth.service';
import { ObfuscatedLogger } from '../../common/loggers/obfuscated-logger.service';
import { eq } from 'drizzle-orm';
import { type Request } from 'express';

@Injectable()
export class InvitesService {
  private readonly logger = new ObfuscatedLogger(InvitesService.name);

  constructor(
    @Inject(DATABASE) private readonly db: AppDatabase,
    private readonly organizationAccess: OrganizationAccessService,
    private readonly authService: AuthService,
  ) {}

  private createInviteToken() {
    const token = crypto.randomBytes(32).toString('base64url');
    return {
      token,
      tokenHash: this.hashToken(token),
    };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token, 'utf-8').digest('hex');
  }

  private findInviteById(inviteId: string) {
    return this.db.query.organizationInvites.findFirst({
      where: {
        id: inviteId,
      },
    });
  }

  private matchesTokenHash(token: string, tokenHash: string): boolean {
    const receivedTokenHash = Buffer.from(this.hashToken(token), 'hex');
    const storedTokenHash = Buffer.from(tokenHash, 'hex');
    if (receivedTokenHash.length !== storedTokenHash.length) {
      return false;
    }
    return crypto.timingSafeEqual(receivedTokenHash, storedTokenHash);
  }

  public async createInvite({
    email,
    organizationId,
    id: invitedByUserId,
  }: InviteDto & Pick<AuthUser, 'id'>) {
    await this.organizationAccess.requireMinimumRole(
      { by: 'id', value: organizationId },
      invitedByUserId,
      'member',
    );

    const { token, tokenHash } = this.createInviteToken();

    const [invite] = await this.db
      .insert(organizationInvites)
      .values({
        email,
        organizationId,
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
        invitedByUserId,
      })
      .returning();

    return {
      invite,
      token,
    };
  }

  public async validateInviteToken({
    inviteId,
    token,
  }: ValidateInviteDto): Promise<boolean> {
    const tokenHash = this.hashToken(token);
    const invite = await this.findInviteById(inviteId);

    if (!invite) {
      throw new UnauthorizedException('Invalid not found');
    }

    if (invite.status !== 'pending') {
      throw new BadRequestException('Invite has already been used or revoked');
    }

    if (invite.expiresAt < new Date()) {
      throw new BadRequestException('Invite has expired');
    }
    const isValid = this.matchesTokenHash(token, tokenHash);

    if (!token || !isValid) {
      throw new UnauthorizedException('Invalid invite token');
    }

    return true;
  }

  public async registerFromInvite(
    { inviteId, token, name, password }: RegisterInviteDto,
    req: Request,
  ) {
    await this.validateInviteToken({ inviteId, token });

    const invite = await this.findInviteById(inviteId);
    if (!invite) {
      throw new UnauthorizedException('Invalid not found');
    }

    const { user, rawResponseHeaders } = await this.authService.signUp(
      { name, email: invite.email, password },
      req,
    );

    try {
      await this.db.transaction(async (tx) => {
        await tx.insert(organizationMembers).values({
          organizationId: invite.organizationId,
          userId: user.user.id,
          role: 'member',
        });

        await tx
          .update(organizationInvites)
          .set({
            status: 'accepted',
            acceptedAt: new Date(),
            tokenHash: null,
          })
          .where(eq(organizationInvites.id, inviteId));
      });
    } catch (error) {
      this.logger.error('Failed to finalize invite registration', {
        inviteId,
        userId: user.user.id,
        error,
      });
      throw error;
    }

    return { user, rawResponseHeaders };
  }
}
