import {
  Controller,
  Get,
  Inject,
  Post,
  Req,
  Body,
  Res,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { AuthService } from './auth.service';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { signInEmailSchema } from '@repo/contracts';
import type { SignInEmailInput, SignInEmailResponse } from '@repo/contracts';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from "../../common/decorators/current-user.decorator";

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
  me(@Req() req: Request, @CurrentUser() user: any) {
    Logger.debug(`Current user: ${JSON.stringify(user)}`);
    return this.authService.me(req);
  }
}
