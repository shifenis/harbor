import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { backendEnv } from '@repo/env/server';
import { betterAuth } from 'better-auth';
import { bearer, jwt } from 'better-auth/plugins';
import {
  DEFAULT_JWK_ALG,
  DEFAULT_JWK_CRV,
  JWKS_GRACE_PERIOD_MS,
} from '../../common/constant';
import { db } from '../database/provider';
import * as tables from '../database/schema';
import { appUsers } from '../database/schema';

const schema = { ...tables };

type AppUserType = 'consulee' | 'client';

function resolveAppUserType(context: { path?: string } | null): AppUserType {
  if (context?.path?.includes('/magic-link/verify')) {
    return 'client';
  }

  return 'consulee';
}

export const auth = betterAuth({
  baseURL: backendEnv.BETTER_AUTH_URL,
  secret: backendEnv.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    schema: {
      ...schema,
      jwks: tables.jwks,
      user: tables.users,
      session: tables.sessions,
      account: tables.accounts,
      appUser: tables.appUsers,
      verification: tables.verifications,
    },
    provider: 'pg',
  }),
  emailAndPassword: {
    enabled: true,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user, context) => {
          const now = new Date();
          const type = resolveAppUserType(context);

          await db
            .insert(appUsers)
            .values({
              userId: user.id,
              type,
              createdAt: now,
              updatedAt: now,
            })
            .onConflictDoUpdate({
              target: appUsers.userId,
              set: {
                type,
                updatedAt: now,
              },
            });
        },
      },
    },
  },
  user: {
    deleteUser: {
      enabled: true,
    },
    additionalFields: {
      userType: {
        type: ['consulee', 'client'],
        required: false,
        returned: true,
      },
    }
  },
  plugins: [
    bearer(),
    jwt({
      jwt: {
        definePayload: async ({ user }) => {
          const appUser = await db.query.appUsers.findFirst({
            where: {
              userId: user.id,
            },
          });
          return {
            sub: user.id,
            name: user.name,
            email: user.email,
            userType: appUser?.type,
          };
        },
      },
      jwks: {
        keyPairConfig: {
          alg: DEFAULT_JWK_ALG,
          crv: DEFAULT_JWK_CRV,
        },
        rotationInterval: 60 * 60 * 24 * 30, // 30 days
        gracePeriod: JWKS_GRACE_PERIOD_MS, // 7 days
      },
    }),
  ],
});
