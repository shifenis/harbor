import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { eq } from 'drizzle-orm';
import {
  AUTH_INJECT_TOKEN,
  type AuthInstance,
  type SignUpEmailBody,
} from '../src/auth/auth.type';
import { DATABASE } from '../src/database/provider';
import { users } from '../src/database/schema';
import type { AppDatabase } from '../src/database/types';


@Injectable()
export class InternalService {
  constructor(
    @Inject(AUTH_INJECT_TOKEN) private readonly authConfig: AuthInstance,
    @Inject(DATABASE) private readonly db: AppDatabase,
  ) {}

  public async createUser(body: SignUpEmailBody) {
    Logger.debug(`Creating user ${JSON.stringify(body)}`);

    return this.authConfig.api.signUpEmail({
      body: body,
    });
  }

  public async deleteUser(userId: string) {
    const user = await this.db.query.users.findFirst({
      where: {
        id: userId,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }
    await this.db.delete(users).where(eq(users.id, user.id));
    Logger.debug(`Deleted user ${JSON.stringify(user)}`);
    return user;
  }
}
