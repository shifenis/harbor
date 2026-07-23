import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { isBetterAuthErrorResponse } from '../common/utils/mappers';
import {
  AUTH_INJECT_TOKEN,
  type AuthInstance,
  type SignUpEmailBody,
} from '../src/auth/auth.type';
import { AuthService } from '../src/auth/services/auth.service';
import { DATABASE } from '../src/database/provider';
import { users } from '../src/database/schema';
import type { AppDatabase } from '../src/database/types';
import { ObfuscatedLogger } from "../common/loggers/obfuscated-logger.service";

@Injectable()
export class InternalService {
  private readonly logger: ObfuscatedLogger;

  constructor(
    private readonly authService: AuthService,
    @Inject(DATABASE) private readonly db: AppDatabase,
    @Inject(AUTH_INJECT_TOKEN) private readonly authConfig: AuthInstance,
  ) {
    this.logger = new ObfuscatedLogger(InternalService.name);
  }

  public async createUser(body: SignUpEmailBody) {
    try {
      const signUpResponse = await this.authConfig.api.signUpEmail({
        body,
        asResponse: true,
        returnHeaders: true,
        returnStatus: true,
      });

      const signUpPayload = await signUpResponse.json();

      if (!signUpResponse.ok) {
        if (isBetterAuthErrorResponse(signUpPayload)) {
          throw new BadRequestException(
            signUpPayload.message ?? 'Sign-up failed',
          );
        }
        throw new BadRequestException('Sign-up failed');
      }

      const sessionCookie = signUpResponse.headers.get('set-cookie') ?? '';

      const sessionResponse = await this.authService.getSession({
        headers: { cookie: sessionCookie },
      });

      const token = sessionResponse.headers.get('set-auth-jwt');

      if (!token) {
        this.logger.error('JWT token not found after sign-up');
        throw new InternalServerErrorException('Failed to generate JWT token');
      }

      return {
        token,
        user: signUpPayload.user,
      };
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }
      this.logger.error('Error creating user', error);
      throw new InternalServerErrorException('Error creating user');
    }
  }

  public async deleteUser(userId: string) {
    const user = await this.db.query.users.findFirst({
      where: {
        id: userId,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }
    await this.db.delete(users).where(eq(users.id, user.id));
    this.logger.debug(`Deleted user ${JSON.stringify(user)}`);
    return user;
  }
}
