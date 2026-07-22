import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DATABASE } from '../../database/provider';
import { jwks } from '../../database/schema';
import { type AppDatabase } from '../../database/types';

type JwksRow = typeof jwks.$inferSelect;

const DEFAULT_JWK_ALG = 'EdDSA';
const DEFAULT_JWK_CRV = 'Ed25519';
const JWKS_GRACE_PERIOD_MS = 1000 * 60 * 60 * 24 * 7;

@Injectable()
export class KeysService {
  private readonly keysCache = new Map<string, JwksRow>();

  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  async findJwkByKid(kid: string): Promise<JwksRow | null> {
    if (this.keysCache.has(kid)) {
      const cachedKey = this.keysCache.get(kid)!;
      return this.isUsableForVerification(cachedKey) ? cachedKey : null;
    }

    const result = await this.db.query.jwks.findFirst({
      where: (jwk) => eq(jwk.id, kid),
    });

    if (!result) {
      return null;
    }

    this.keysCache.set(kid, result);

    return this.isUsableForVerification(result) ? result : null;
  }

  async getPublicJwks() {
    const rows = await this.db.query.jwks.findMany();

    return {
      keys: rows
        .filter((row) => this.isUsableForVerification(row))
        .map((row) => ({
          alg: DEFAULT_JWK_ALG,
          crv: DEFAULT_JWK_CRV,
          ...JSON.parse(row.publicKey),
          kid: row.id,
        })),
    };
  }

  private isUsableForVerification(key: JwksRow): boolean {
    if (!key.expiresAt) {
      return true;
    }

    return key.expiresAt.getTime() + JWKS_GRACE_PERIOD_MS > Date.now();
  }
}
