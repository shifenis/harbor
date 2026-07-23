import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Logger,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { SignInEmailInput, SignInEmailResponse } from '@repo/contracts';
import { signInEmailSchema } from '@repo/contracts';
import type { Request, Response } from 'express';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthService } from './services/auth.service';
import { type User } from 'better-auth';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('sign-in/email')
  public async signIn(
    @Body(new ZodValidationPipe(signInEmailSchema)) body: SignInEmailInput,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<SignInEmailResponse> {
    const response = await this.authService.signIn(body, req);
    const { rawResponseHeaders, user } = response;

    rawResponseHeaders.forEach((value, key) => res.setHeader(key, value));

    return user;
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    await this.authService.logout(req);
    res.status(HttpStatus.OK).send();
  }

  @Get('me')
  @Authenticated()
  public async me(
    @Req() req: Request,
    @CurrentUser() user: User,
  ) {
    return this.authService.me(user.id);
  }

  @Get('jwks')
  public getJwks() {
    return this.authService.getJwks();
  }
}
