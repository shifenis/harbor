import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { type User } from 'better-auth';
import type { Request, Response } from 'express';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { MeResponseDto, SignInEmailDto, SignInEmailResponseDto } from "./auth.dto";
import { AUTH_COOKIE_NAME } from './constant';
import { AuthService } from './services/auth.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { AVATAR_MAX_BYTES } from './services/avatar.util';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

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

  @Post('me/avatar')
  @Authenticated()
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: AVATAR_MAX_BYTES } }),
  )
  public async updateAvatar(
    @CurrentUser() user: User,
    @UploadedFile() file?: Express.Multer.File,
  ): Promise<MeResponseDto> {
    if (!file) {
      throw new BadRequestException('file is required');
    }
    return this.authService.updateAvatar(user.id, file);
  }

  @Get('avatar/:userId')
  @Authenticated()
  public async getAvatar(
    @Param('userId') userId: string,
    @Res() res: Response,
  ): Promise<void> {
    const { body, contentType } = await this.authService.getAvatar(userId);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    body.on('error', (error) => {
      this.logger.error('Error streaming avatar body', error);
      res.destroy(error);
    });
    body.pipe(res);
  }

  @Get('jwks')
  public getJwks() {
    return this.authService.getJwks();
  }
}
