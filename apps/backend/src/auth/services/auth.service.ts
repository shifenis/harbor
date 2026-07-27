import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import {
  type MeResponse,
  type SignInEmailInput,
  signInEmailResponseSchema,
} from '@repo/contracts';
import { ObfuscatedLogger } from '../../../common/loggers/obfuscated-logger.service';

import { User } from 'better-auth';
import { type Request } from 'express';
import { DATABASE } from '../../database/provider';
import { type AppDatabase } from '../../database/types';
import type { AuthInstance } from '../auth.type';
import { AUTH_INJECT_TOKEN } from '../auth.type';
import { KeysService } from './keys.service';

type GetSessionOptions = NonNullable<
  Parameters<AuthInstance['api']['getSession']>[0]
>;
type GetSessionResult = Awaited<ReturnType<AuthInstance['api']['getSession']>>;

@Injectable()
export class AuthService {
  private readonly logger = new ObfuscatedLogger(AuthService.name);

  constructor(
    @Inject(AUTH_INJECT_TOKEN) private readonly authConfig: AuthInstance,
    @Inject(DATABASE) private readonly db: AppDatabase,
    private readonly keysService: KeysService,
  ) {}

  public async signIn(body: SignInEmailInput, req: Request) {
    try {
      const signInResponse = await this.authConfig.api.signInEmail({
        body: {
          email: body.email,
          password: body.password,
        },
        headers: req.headers as Record<string, string>,
        returnHeaders: true,
        returnStatus: true,
        asResponse: true,
      });

      if (!signInResponse.ok) {
        throw new UnauthorizedException('Invalid credentials');
      }

      const signInPayload = await signInResponse.json();

      const sessionCookie = signInResponse.headers.get('set-cookie') ?? '';
      const sessionResponse = await this.getSession({
        headers: { cookie: sessionCookie },
      });

      const token = sessionResponse.headers.get('set-auth-jwt');

      if (!token) {
        this.logger.error('JWT token not found in getSession response headers');
        throw new InternalServerErrorException('Failed to generate JWT token');
      }

      const {
        success,
        data: user,
        error,
      } = signInEmailResponseSchema.safeParse({
        ...signInPayload,
        token,
      });

      if (!success) {
        this.logger.error('Failed to parse sign-in response', error);
        throw new InternalServerErrorException(
          'Failed to parse sign-in response',
        );
      }

      const responseHeaders = new Headers();
      responseHeaders.set('set-cookie', sessionCookie);
      responseHeaders.set('set-auth-jwt', token);

      return {
        user,
        rawResponseHeaders: responseHeaders,
      };
    } catch (error: any) {
      this.logger.error('Better Auth sign-in failed', {
        name: error?.name,
        message: error?.message,
        cause: error?.cause,
        status: error?.status,
        statusCode: error?.statusCode,
      });

      if (
        error instanceof UnauthorizedException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      if (error?.status === 401 || error?.statusCode === 401) {
        throw new UnauthorizedException(
          error?.message ?? 'Invalid credentials',
        );
      }

      throw new InternalServerErrorException(
        error?.message ?? 'Better Auth sign-in failed',
      );
    }
  }
  public async logout(req: Request) {
    return this.authConfig.api.signOut({
      headers: req.headers as Record<string, string>,
      asResponse: true,
      returnStatus: true,
      returnHeaders: true,
    });
  }

  public async me(userid: User['id']): Promise<MeResponse> {
    try {
      const user = await this.db.query.users.findFirst({
        where: {
          id: userid,
        },
        columns: {
          id: true,
          name: true,
        },
        with: {
          appUser: {
            columns: {
              type: true,
            },
          },
        },
      });

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      if (!user.appUser) {
        this.logger.error('User is missing appUser profile', {
          userId: userid,
        });
        throw new InternalServerErrorException('User type is missing');
      }

      return {
        id: user.id,
        name: user.name,
        type: user.appUser.type,
      };
    } catch (error) {
      this.logger.error('Failed to fetch user', error);
      if (
        error instanceof UnauthorizedException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to fetch user');
    }
  }

  public async getJwks() {
    return this.keysService.getPublicJwks();
  }

  public getSession(
    options?: GetSessionOptions & { asResponse?: true | undefined },
  ): Promise<Response>;
  public getSession(
    options: GetSessionOptions & { asResponse?: false | undefined },
  ): Promise<GetSessionResult>;
  public getSession(
    options?: GetSessionOptions,
  ): Promise<Response | GetSessionResult> {
    const sessionOptions = options ?? ({} as GetSessionOptions);

    try {
      const webHeaders = new Headers();
      if (sessionOptions.headers) {
        const rawHeaders = sessionOptions.headers as Record<string, string>;
        Object.entries(rawHeaders).forEach(([key, value]) => {
          if (value) webHeaders.append(key, value);
        });
      }

      this.logger.debug(
        `Getting session with headers: ${JSON.stringify(Object.fromEntries(webHeaders.entries()))}`,
      );

      return this.authConfig.api.getSession({
        ...sessionOptions,
        headers: webHeaders,
        asResponse: sessionOptions.asResponse ?? true,
        returnStatus: sessionOptions.returnStatus ?? true,
        returnHeaders: sessionOptions.returnHeaders ?? true,
      });
    } catch (error) {
      this.logger.error('Failed to get session', error);
      throw new InternalServerErrorException('Failed to get session');
    }
  }
}
