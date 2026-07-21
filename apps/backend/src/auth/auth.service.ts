import {
  Inject,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  SessionUser,
  type SignInEmailInput,
  signInEmailResponseSchema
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
    try {
      const rawResponse: Response = await this.authConfig.api
        .signInEmail({
          body: {
            email: body.email,
            password: body.password,
          },
          headers: req.headers as Record<string, string>,
          returnHeaders: true,
          returnStatus: true,
          asResponse: true,
        })
        .then((res) => res.json());

      const user = signInEmailResponseSchema.parse(rawResponse);

      return {
        user,
        rawResponse,
      };
    } catch (error) {
      throw new InternalServerErrorException(error);
    }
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
    const session: SessionUser = await this.getSession(req)
      .then((res) => res.json())
      .catch(() => null);
    if (!session) {
      throw new UnauthorizedException('No session found');
    }

    console.log('Session:', session);

    return session;
  }

  private getSession(req: Request) {
    return this.authConfig.api.getSession({
      headers: req.headers as Record<string, string>,
      asResponse: true,
      returnStatus: true,
      returnHeaders: true,
    });
  }
}
