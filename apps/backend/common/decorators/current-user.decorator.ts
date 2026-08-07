import { createParamDecorator } from '@nestjs/common';
import { auth } from "../../src/auth/auth.config";

export type AuthUser = typeof auth.$Infer.Session.user;

export const CurrentUser = createParamDecorator((_data, context): AuthUser => {
  const request = context.switchToHttp().getRequest();
  return request.user as AuthUser;
});
