import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { relations } from './schema/relations';

export type AppDatabase = NodePgDatabase<typeof relations>;
