import { Inject, Injectable } from '@nestjs/common';
import { asc } from 'drizzle-orm';
import { DATABASE } from '../database/provider';

import type { AppDatabase } from '../database/types';

@Injectable()
export class OrganizationsService {
  constructor(@Inject(DATABASE) private readonly db: AppDatabase) {}

  async findAll() {
    return this.db.query.organizations.findMany({
      orderBy: (org) => asc(org.name),
    });
  }
}
