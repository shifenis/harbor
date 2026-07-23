import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/provider';
import { jwks } from '../../database/schema';
import { type AppDatabase } from '../../database/types';
import {
  DEFAULT_JWK_ALG,
  DEFAULT_JWK_CRV,
  JWKS_GRACE_PERIOD_MS,
} from '../../../common/constant';

type JwksRow = typeof jwks.$inferSelect;

interface CachedJwk {
  row: JwksRow;
  cachedAt: number;
}

@Injectable()
export class KeysService {
  private readonly CACHE_TTL_MS = 5 * 60 * 1000; // 5 minuti
  private readonly keysCache = new Map<string, CachedJwk>();

  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  async findJwkByKid(kid: string): Promise<JwksRow | null> {
    const cached = this.keysCache.get(kid);

    if (cached && this.isCacheValid(cached)) {
      return this.isUsableForVerification(cached.row) ? cached.row : null;
    }

    const result = await this.db.query.jwks.findFirst({
      where: { id: kid },
    });

    if (!result) {
      this.keysCache.delete(kid); // rimuovi eventuale entry scaduta
      return null;
    }

    this.keysCache.set(kid, { row: result, cachedAt: Date.now() });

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

  private isCacheValid(cached: CachedJwk): boolean {
    return Date.now() - cached.cachedAt < this.CACHE_TTL_MS;
  }

  private isUsableForVerification(key: JwksRow): boolean {
    if (!key.expiresAt) {
      return true;
    }

    return key.expiresAt.getTime() + JWKS_GRACE_PERIOD_MS > Date.now();
  }
}
