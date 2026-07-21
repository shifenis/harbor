import { Inject, Injectable } from '@nestjs/common';
import { AUTH_INJECT_TOKEN } from './auth.type';
import type { AuthInstance } from './auth.type';

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_INJECT_TOKEN) private readonly authConfig: AuthInstance,
  ) {}

  public signIn() {
    return this.authConfig.api.signInEmail()
  }
}
