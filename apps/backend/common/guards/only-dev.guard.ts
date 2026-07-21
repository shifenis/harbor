import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DEV_ONLY_KEY } from '../decorators/dev-only.decorators';
import { backendEnv } from '@repo/env';

@Injectable()
export class InternalAccessGuard implements CanActivate {
  private readonly allowedEnvironments = ['development', 'test'];
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isDevOnly = this.reflector.getAllAndOverride<boolean>(DEV_ONLY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!isDevOnly) {
      return true;
    }
    const isAllowed = this.allowedEnvironments.includes(backendEnv.NODE_ENV);

    if (!isAllowed) {
      throw new NotFoundException();
    }
    return true;
  }
}
