import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import * as jose from 'jose';
import { KeysService } from '../services/keys.service';
import {
  DEFAULT_JWK_ALG,
  DEFAULT_JWK_CRV,
  JWT_ISSUER,
} from '../../../common/constant';
import { AUTH_COOKIE_NAME } from '../constant';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly keysService: KeysService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const tokenFromCookie = request.cookies?.[AUTH_COOKIE_NAME];
    const tokenFromHeader = this.extractTokenFromHeader(request);
    const token = tokenFromCookie ?? tokenFromHeader;

    if (!token) {
      throw new UnauthorizedException('Token di autenticazione non trovato');
    }

    try {
      const protectedHeader = jose.decodeProtectedHeader(token);
      const kid = protectedHeader.kid;

      if (!kid) {
        throw new UnauthorizedException(
          'Il token non contiene un Key ID (kid) valido',
        );
      }

      const dbKeyRow = await this.keysService.findJwkByKid(kid);
      if (!dbKeyRow) {
        throw new UnauthorizedException(
          'Chiave di firma non trovata o revocata',
        );
      }

      const jwkObject = JSON.parse(dbKeyRow.publicKey);

      const jwksStructure = {
        keys: [
          {
            alg: DEFAULT_JWK_ALG,
            crv: DEFAULT_JWK_CRV,
            ...jwkObject,
            kid: dbKeyRow.id,
          },
        ],
      };

      const localKeyStore = jose.createLocalJWKSet(jwksStructure);

      const { payload } = await jose.jwtVerify(token, localKeyStore, {
        issuer: JWT_ISSUER,
        audience: JWT_ISSUER,
        algorithms: [DEFAULT_JWK_ALG],
      });

      request['user'] =
        typeof payload.sub === 'string'
          ? { ...payload, id: payload.sub }
          : payload;
      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      const message =
        error instanceof Error ? error.message : 'errore sconosciuto';
      throw new UnauthorizedException(`Verifica del token fallita: ${message}`);
    }
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
