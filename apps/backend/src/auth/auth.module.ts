import { Module } from '@nestjs/common';
import { auth } from './auth.config';
import { AuthService } from './services/auth.service';
import { AuthController } from './auth.controller';
import { AUTH_INJECT_TOKEN } from './auth.type';
import { KeysService } from './services/keys.service';
import { AvatarService } from './services/avatar.service';
import { JwtGuard } from './guards/jwt.guard';
import { DatabaseModule } from '../database/database.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [DatabaseModule, StorageModule],
  controllers: [AuthController],
  providers: [
    {
      provide: AUTH_INJECT_TOKEN,
      useValue: auth,
    },
    AuthService,
    KeysService,
    AvatarService,
    JwtGuard,
  ],
  exports: [AUTH_INJECT_TOKEN, AuthService, JwtGuard, KeysService],
})
export class AuthModule {}
