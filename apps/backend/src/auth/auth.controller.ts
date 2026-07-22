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

    rawResponseHeaders.forEach((value, key) => {
      res.setHeader(key, value);
    });

    res.status(HttpStatus.OK).json(user);
    return user;
  }

  @Post('logout')
  logout(@Req() req: Request) {
    return this.authService.logout(req);
  }

  @Get('me')
  @Authenticated()
  public async me(
    @Req() req: Request,
    @Res() res: Response,
    @CurrentUser() user: User,
  ) {
    const userData = await this.authService.me(user.id);
    res.status(HttpStatus.OK).json(userData);
  }

  @Get('jwks')
  public async getJwks(@Res() response: Response) {
    try {
      const jwks = await this.authService.getJwks();
      response.status(HttpStatus.OK).json(jwks);
    } catch (error: Error | any) {
      Logger.error('Failed to get JWKS', error);
      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        message: 'Failed to get JWKS',
        error: error.message,
      });
    }
  }
}
