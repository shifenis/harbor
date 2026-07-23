import { defineRelations } from 'drizzle-orm';
import {
  users,
  appUsers,
  sessions,
  accounts,
  verifications,
  jwks,
} from './auth';
import { organizations, organizationMembers } from './organization';

export const relations = defineRelations(
  {
    users,
    appUsers,
    sessions,
    accounts,
    verifications,
    jwks,
    organizations,
    organizationMembers,
  },
  (r) => ({
    users: {
      appUser: r.one.appUsers({
        from: r.users.id,
        to: r.appUsers.userId,
      }),
      sessions: r.many.sessions(),
      accounts: r.many.accounts(),
      organizationMemberships: r.many.organizationMembers(),
    },
    appUsers: {
      user: r.one.users({
        from: r.appUsers.userId,
        to: r.users.id,
      }),
    },
    sessions: {
      user: r.one.users({
        from: r.sessions.userId,
        to: r.users.id,
      }),
    },
    accounts: {
      user: r.one.users({
        from: r.accounts.userId,
        to: r.users.id,
      }),
    },
    organizations: {
      members: r.many.organizationMembers(),
    },
    organizationMembers: {
      organization: r.one.organizations({
        from: r.organizationMembers.organizationId,
        to: r.organizations.id,
      }),
      user: r.one.users({
        from: r.organizationMembers.userId,
        to: r.users.id,
      }),
    },
  }),
);
