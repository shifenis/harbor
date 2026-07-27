import type { Config } from 'drizzle-kit';
import { backendEnv } from '@repo/env/server';

export default {
  schema: './src/database/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: backendEnv.DATABASE_URL,
  },
  strict: true,
  verbose: true,
} satisfies Config;
