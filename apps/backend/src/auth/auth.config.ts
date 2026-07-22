import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { jwt } from "better-auth/plugins"
import { db } from '../database/provider';
import * as schema from '../database/schema';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    schema: {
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
    }
  },
  plugins: [
    jwt()
  ]
});
