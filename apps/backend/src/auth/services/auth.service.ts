/// <reference types="multer" />
import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  type MeResponse,
  type SignInEmailInput,
  type SignUpEmailInput,
  signInEmailResponseSchema,
} from '@repo/contracts';
import { ObfuscatedLogger } from '../../../common/loggers/obfuscated-logger.service';

import { User } from 'better-auth';
import { type Request } from 'express';
import { Readable } from 'node:stream';
import { DATABASE } from '../../database/provider';
import { type AppDatabase } from '../../database/types';
import type { AuthInstance } from '../auth.type';
import { AUTH_INJECT_TOKEN } from '../auth.type';
import { KeysService } from './keys.service';
import { AvatarService } from './avatar.service';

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
    private readonly avatarService: AvatarService,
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

      return await this.finalizeSession(signInPayload, sessionCookie);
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

  public async signUp(body: SignUpEmailInput, req: Request) {
    try {
      const signUpResponse = await this.authConfig.api.signUpEmail({
        body: {
          name: body.name,
          email: body.email,
          password: body.password,
        },
        headers: req.headers as Record<string, string>,
        returnHeaders: true,
        returnStatus: true,
        asResponse: true,
      });

      if (!signUpResponse.ok) {
        this.logger.error('Better Auth sign-up failed', {
          status: signUpResponse.status,
          statusText: signUpResponse.statusText,
        });
        throw new BadRequestException('Unable to complete registration');
      }

      const signUpPayload = await signUpResponse.json();
      const sessionCookie = signUpResponse.headers.get('set-cookie') ?? '';

      return await this.finalizeSession(signUpPayload, sessionCookie);
    } catch (error: any) {
      this.logger.error('Better Auth sign-up failed', {
        name: error?.name,
        message: error?.message,
        cause: error?.cause,
        status: error?.status,
        statusCode: error?.statusCode,
      });

      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      throw new BadRequestException('Unable to complete registration');
    }
  }

  private async finalizeSession(signInPayload: unknown, sessionCookie: string) {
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
      ...(signInPayload as Record<string, unknown>),
      token,
    });

    if (!success) {
      this.logger.error('Failed to parse auth response', error);
      throw new InternalServerErrorException('Failed to parse auth response');
    }

    const responseHeaders = new Headers();
    responseHeaders.set('set-cookie', sessionCookie);
    responseHeaders.set('set-auth-jwt', token);

    return {
      user,
      rawResponseHeaders: responseHeaders,
    };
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
          email: true,
          image: true,
          emailVerified: true,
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

      const userType = user.appUser.type;
      return {
        ...user,
        image: user.image ? `/auth/avatar/${user.id}` : undefined,
        type: userType,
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

  public async updateAvatar(
    userId: string,
    file: Express.Multer.File,
  ): Promise<MeResponse> {
    await this.avatarService.replaceAvatar(userId, file);
    return this.me(userId);
  }

  public async getAvatar(
    userId: string,
  ): Promise<{ body: Readable; contentType: string }> {
    return this.avatarService.getAvatar(userId);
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
