import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type {
  MeResponse,
  SignInEmailInput,
  SignInEmailResponse,
} from '@repo/contracts';
import { signInEmailSchema } from '@repo/contracts';
import { type User } from 'better-auth';
import type { Request, Response } from 'express';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthService } from './services/auth.service';
import { AUTH_COOKIE_NAME } from './constant';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-in/email')
  @HttpCode(HttpStatus.OK)
  public async signIn(
    @Body(new ZodValidationPipe(signInEmailSchema)) body: SignInEmailInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInEmailResponse> {
    const response = await this.authService.signIn(body, req);
    const { rawResponseHeaders, user } = response;

    rawResponseHeaders.forEach((value, key) => res.setHeader(key, value));

    res.cookie(AUTH_COOKIE_NAME, user.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 1000 * 60 * 60 * 24, // 24h
    });
    return user;
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    await this.authService.logout(req);
    res.status(HttpStatus.OK).send();
  }

  @Get('me')
  @Authenticated()
  public async me(@Req() req: Request, @CurrentUser() user: User): Promise<MeResponse> {
    return this.authService.me(user.id);
  }

  @Get('jwks')
  public getJwks() {
    return this.authService.getJwks();
  }
}
