import type { FactoryProvider } from '@nestjs/common';
import { backendEnv } from '@repo/env';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';
import { AppDatabase } from './types';

export const DATABASE = Symbol('DATABASE');

const pool = new Pool({
  connectionString: backendEnv.DATABASE_URL,
  ssl: backendEnv.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
});

export const db: AppDatabase = drizzle(pool, { schema });

const databaseProvider: FactoryProvider<AppDatabase> = {
  provide: DATABASE,
  useFactory: (): AppDatabase => db,
};

export { pool, databaseProvider };
