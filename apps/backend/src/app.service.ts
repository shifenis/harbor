import { Inject, Injectable, Logger } from '@nestjs/common';
import { DATABASE } from './database/provider';
import type { AppDatabase } from './database/types';
@Injectable()
export class AppService {
  private readonly logger: Logger;

  constructor(@Inject(DATABASE) private readonly dbConnection: AppDatabase) {
    this.logger = new Logger(AppService.name);
  }

  healthz(): string {
    return 'OK';
  }

  async dbHealthz(): Promise<string> {
    return await this.dbConnection
      .execute('SELECT 1')
      .then(() => 'OK')
      .catch((e) => {
        Logger.error('Database health check failed', e);
        return 'ERROR';
      });
  }
}
