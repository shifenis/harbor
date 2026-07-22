import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import {
  SessionUser,
  type SignInEmailInput,
  SignInEmailResponse,
  signInEmailResponseSchema,
} from '@repo/contracts';

import { type Request } from 'express';
import { auth } from './auth.config';
import type { AuthInstance } from './auth.type';
import { AUTH_INJECT_TOKEN } from './auth.type';

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_INJECT_TOKEN) private readonly authConfig: AuthInstance,
  ) {}

  public async signIn(body: SignInEmailInput, req: Request) {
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

    const signInPayload = await signInResponse.json();

    const mergedHeaders = new Headers(signInResponse.headers);
    const cookieHeader = signInResponse.headers.get('set-cookie');

    const sessionHeaders = {
      ...Object.fromEntries(Object.entries(req.headers)),
      cookie: cookieHeader ?? '',
    };

    const getSessionResponse = await this.getSession(sessionHeaders);
    const token = getSessionResponse.headers.get('set-auth-jwt');

    getSessionResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'set-auth-jwt') {
        mergedHeaders.set(key, value);
      }
    });

    const response = {
      ...signInPayload,
      token: token,
    };

    const {
      success,
      data: user,
      error,
    } = signInEmailResponseSchema.safeParse(response);
    if (!success) {
      Logger.error('Failed to parse sign-in response', error);
      throw new InternalServerErrorException(
        'Failed to parse sign-in response',
      );
    }

    return {
      user,
      rawResponseHeaders: mergedHeaders,
    };
  }

  public logout(req: Request) {
    this.authConfig.api.signOut({
      headers: req.headers as Record<string, string>,
      asResponse: true,
      returnStatus: true,
      returnHeaders: true,
    });
  }

  public async me(req: Request): Promise<SessionUser> {
    const headers = req.headers as Record<string, string>;
    const session: SessionUser = await this.getSession(headers)
      .then((res) => res.json())
      .catch(() => null);
    if (!session) {
      throw new UnauthorizedException('No session found');
    }

    console.log('Session:', session);

    return session;
  }

  private getSession(headers: HeadersInit) {
    return this.authConfig.api.getSession({
      headers,
      asResponse: true,
      returnStatus: true,
      returnHeaders: true,
    });
  }
}
