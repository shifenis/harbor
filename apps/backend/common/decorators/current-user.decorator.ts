import { createParamDecorator } from '@nestjs/common';

type AuthUser = {
  id: string;
};

export const CurrentUser = createParamDecorator((_data, req): AuthUser => {
  const request = req.switchToHttp().getRequest();
  return request.user as AuthUser;
});
