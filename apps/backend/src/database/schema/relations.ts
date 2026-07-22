import { relations, } from 'drizzle-orm';
import { users, appUsers, sessions, accounts } from './auth';

export const usersRelations = defineRelations(users, ({ one, many }) => ({
  appUser: one(appUsers, {
    fields: [users.id],
    references: [appUsers.userId],
  }),
  sessions: many(sessions),
  accounts: many(accounts),
}));

export const appUsersRelations = relations(appUsers, ({ one }) => ({
  user: one(users, {
    fields: [appUsers.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, {
    fields: [accounts.userId],
    references: [users.id],
  }),
}));
