import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthUser } from '../decorators/current-user.decorator';
import { ObfuscatedLogger } from '../loggers/obfuscated-logger.service';

@Injectable()
export class ConsuleeOnlyGuard implements CanActivate {
  private logger = new ObfuscatedLogger();

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as AuthUser | undefined;
    if (!user) throw new UnauthorizedException('User not authenticated');
    if (user?.userType !== 'consulee') {
      this.logger.log(
        `Access denied for user ${user.id} with userType ${user.userType}`,
      );
      throw new ForbiddenException('Access denied');
    }
    return true;
  }
}
