import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { AuthUser } from '../../common/decorators/current-user.decorator';
import { ConsuleeOnly } from '../../common/decorators/consulee-only.decorator';
import { InvitesService } from './invites.service';
import {
  InviteDto,
  RegisterInviteDto,
  RegisterInviteResponseDto,
  ValidateInviteDto,
} from './dtos/invite.dto';
import { AUTH_COOKIE_NAME } from '../auth/constant';
import { ApiBearerAuth } from '@nestjs/swagger';
import { ObfuscatedLogger } from '../../common/loggers/obfuscated-logger.service';

@Controller('invites')
export class InvitesController {
  readonly logger = new ObfuscatedLogger(InvitesController.name);

  constructor(private readonly invitesService: InvitesService) {}

  @Put()
  @Authenticated()
  @ConsuleeOnly()
  @ApiBearerAuth('Bearer')
  async createInvite(
    @CurrentUser() user: AuthUser,
    @Body() inviteDto: InviteDto,
  ) {
    const invitePayload = { ...inviteDto, id: user.id };
    const {
      invite: { id: inviteId },
      token,
    } = await this.invitesService.createInvite(invitePayload);

    // TODO: ADD NOTIFICATION SERVICE TO SEND EMAIL WITH TOKEN

    const inviteUrl = `${process.env.FRONTEND_URL}/invites/${inviteId}?token=${token}`;

    return {
      token,
      inviteUrl,
    };
  }

  @Post('validate')
  public async validateInvite(
    @Body() validateInviteDto: ValidateInviteDto,
  ): Promise<{ valid: boolean }> {
    const isValid =
      await this.invitesService.validateInviteToken(validateInviteDto);
    return { valid: isValid };
  }

  @Post('register')
  @HttpCode(HttpStatus.OK)
  public async registerInvite(
    @Body() registerInviteDto: RegisterInviteDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<RegisterInviteResponseDto> {
    const { user, rawResponseHeaders } =
      await this.invitesService.registerFromInvite(registerInviteDto, req);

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
}
