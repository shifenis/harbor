import { Controller, Get, Inject, Post, Req, Body, Res } from '@nestjs/common';
import type { Response, Request } from 'express';
import { AuthService } from './auth.service';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { signInEmailSchema } from '@repo/contracts';
import type { SignInEmailInput, SignInEmailResponse } from '@repo/contracts';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-in/email')
  signIn(
    @Body(new ZodValidationPipe(signInEmailSchema)) body: SignInEmailInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInEmailResponse> {
    return this.authService.signIn(body, req);
  }

  @Post('logout')
  logout(@Req() req: Request) {
    return this.authService.logout(req);
  }

  @Get('me')
  me(@Req() req: Request) {
    return this.authService.me(req);
  }
}
