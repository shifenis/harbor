import type { FactoryProvider } from '@nestjs/common';
import { backendEnv } from '@repo/env/server';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { relations } from './schema/relations';
import { AppDatabase } from './types';

export const DATABASE = Symbol('DATABASE');

const pool = new Pool({
  connectionString: backendEnv.DATABASE_URL,
  ssl: backendEnv.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
});

export const db = drizzle<typeof relations>({ client: pool, relations });
const databaseProvider: FactoryProvider<AppDatabase> = {
  provide: DATABASE,
  useFactory: (): AppDatabase => db,
};

export { pool, databaseProvider };
