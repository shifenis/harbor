import { backendEnv } from '@repo/env/server';

export const DEFAULT_JWK_ALG = 'EdDSA';
export const DEFAULT_JWK_CRV = 'Ed25519';
export const JWKS_GRACE_PERIOD_MS = 1000 * 60 * 60 * 24 * 7;
export const JWT_ISSUER = backendEnv.BETTER_AUTH_URL;
