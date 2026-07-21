import { Module } from '@nestjs/common';
import { auth } from './auth.config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AUTH_INJECT_TOKEN } from "./auth.type";

@Module({
  imports: [],
  controllers: [AuthController],
  providers: [
    {
      provide: AUTH_INJECT_TOKEN,
      useValue: auth,
    },
    AuthService,
  ],
  exports: [AUTH_INJECT_TOKEN, AuthService],
})
export class AuthModule {}
