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
import { type User } from 'better-auth';
import type { Request, Response } from 'express';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MeResponseDto, SignInEmailDto, SignInEmailResponseDto } from "./auth.dto";
import { AUTH_COOKIE_NAME } from './constant';
import { AuthService } from './services/auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-in/email')
  @HttpCode(HttpStatus.OK)
  public async signIn(
    @Body() body: SignInEmailDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInEmailResponseDto> {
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
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const response = await this.authService.logout(req);

    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
  }

  @Get('me')
  @Authenticated()
  public async me(@CurrentUser() user: User): Promise<MeResponseDto> {
    return this.authService.me(user.id);
  }

  @Get('jwks')
  public getJwks() {
    return this.authService.getJwks();
  }
}
