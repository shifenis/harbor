import {
  pgEnum,
  pgTable,
  primaryKey,
  index,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { users } from "./auth";

export const organizationRoleEnum = pgEnum('organization_role', [
  'owner',
  'admin',
  'member',
  'client',
]);

export const organizationStatusEnum = pgEnum('organization_status', [
  'active',
  'inactive',
  'suspended',
  'deleted',
]);

export const organizations = pgTable('organizations', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  status: organizationStatusEnum('status').notNull().default('active'),
});

// TODO: add projects table and relations

export const organizationMembers = pgTable(
  'organization_members',
  {
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: organizationRoleEnum('role').notNull().default('member'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.organizationId, table.userId] }),
    index(`org_members_user_id_idx`).on(table.userId),
  ],
);
