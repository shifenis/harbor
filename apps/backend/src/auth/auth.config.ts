import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { jwt } from 'better-auth/plugins';
import { db } from '../database/provider';
import * as schema from '../database/schema';
import { eq } from 'drizzle-orm';
import { backendEnv } from '@repo/env';

export const auth = betterAuth({
  baseURL: backendEnv.BETTER_AUTH_URL,
  secret: backendEnv.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    schema: {
      ...schema,
      jwks: schema.jwks,
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
    },
    provider: 'pg',
  }),
  emailAndPassword: {
    enabled: true,
  },
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  plugins: [
    jwt({
      jwt: {
        definePayload: async ({ user }) => {
          const appUser = await db.query.appUsers.findFirst({
            where: (userTable) => eq(userTable.userId, user.id),
            columns: {
              type: true,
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
    }),
  ],
});
