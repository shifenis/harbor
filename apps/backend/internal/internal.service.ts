import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  AUTH_INJECT_TOKEN,
  type AuthInstance,
  type SignUpEmailBody,
} from '../src/auth/auth.type';

@Injectable()
export class InternalService {
  constructor(
    @Inject(AUTH_INJECT_TOKEN) private readonly authConfig: AuthInstance,
  ) {}

  public async createUser(body: SignUpEmailBody) {
    
    Logger.debug(`Creating user ${JSON.stringify(body)}`);

    return this.authConfig.api.signUpEmail({
      body: body,
    });
  }

  public async deleteUser(token: string) {
    return this.authConfig.api.deleteUser({
      body: {
        token
      },
    });
  }
}
