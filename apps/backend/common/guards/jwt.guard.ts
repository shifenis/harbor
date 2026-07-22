import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { backendEnv } from '@repo/env';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const jwks = createRemoteJWKSet(new URL(`${backendEnv.BETTER_AUTH_URL}/jwks`));

@Injectable()
export class JwtGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authorizationHeader = request.headers['authorization'];
    const token = authorizationHeader?.split(' ')[1];

    if (!token) {
      throw new UnauthorizedException('Missing Bearer token');
    }

    try {
      const { payload } = await jwtVerify(token, jwks, {
        issuer: backendEnv.BETTER_AUTH_URL,
      });
      request.user = payload;
      return true;
    } catch (error) {
      Logger.error('JWT verification failed:', error);
      throw new UnauthorizedException('Invalid token');
    }
  }
}
