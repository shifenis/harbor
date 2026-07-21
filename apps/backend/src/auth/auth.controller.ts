import { Controller, Get, Inject, Post, Req, Body, Res } from '@nestjs/common';
import type { Response, Request } from 'express';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-in/email')
  signIn(
    @Body() body: any,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.signIn();
  }

  @Post('logout')
  logout() {}

  @Get('me')
  me() {}

  @Get('session')
  getSession() {}
}
