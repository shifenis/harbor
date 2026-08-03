import { backendEnv } from '@repo/env/server';

export const DEFAULT_JWK_ALG = 'EdDSA';
export const DEFAULT_JWK_CRV = 'Ed25519';
export const JWKS_GRACE_PERIOD_MS = 1000 * 60 * 60 * 24 * 7;
// better-auth firma iss/aud usando `new URL(baseURL).origin` (scarta il path).
// Se BETTER_AUTH_URL contiene un path (es. http://localhost/api) dobbiamo
// verificare contro l'origin, altrimenti jose rifiuta il token con
// `unexpected "iss" claim value`. Allineiamo il verificatore al firmatario.
export const JWT_ISSUER = new URL(backendEnv.BETTER_AUTH_URL).origin;
