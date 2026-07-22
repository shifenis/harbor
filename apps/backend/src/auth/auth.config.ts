import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { bearer, jwt } from 'better-auth/plugins';
import { db } from '../database/provider';
import * as tables from '../database/schema';
import { relations } from '../database/schema/relations';
import { backendEnv } from '@repo/env';
import { appUsers } from '../database/schema';

const schema = { ...tables, relations };
const adapterSchema = {
  ...schema,
  user: tables.users,
  session: tables.sessions,
  account: tables.accounts,
  verification: tables.verifications,
  jwks: tables.jwks,
};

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
  schema,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: adapterSchema,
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
          alg: 'EdDSA',
          crv: 'Ed25519',
        },
        rotationInterval: 60 * 60 * 24 * 30, // 30 days
        gracePeriod: 60 * 60 * 24 * 7, // 7 days
      },
    }),
  ],
});
