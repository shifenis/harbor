import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { User } from 'better-auth';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  AddMemberDto,
  CreateOrganizationDto,
  FindMembersResponseDto,
  MemberRoleDto,
  MemberUserIdParamDto,
  OrganizationResponseDto,
  UpdateOrganizationDto
} from './organizations.dto';
import { OrganizationsService } from './organizations.service';

@ApiBearerAuth()
@Authenticated()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  public async create(
    @CurrentUser() user: User,
    @Body() dto: CreateOrganizationDto,
  ) {
    return this.organizationsService.create(user.id, dto);
  }

  @Get()
  public async findAllForUser(@CurrentUser() user: User): Promise<OrganizationResponseDto[]> {
    return this.organizationsService.findAllForUser(user.id);
  }

  @Get(':slug')
  public async findOneBySlug(
    @CurrentUser() user: User,
    @Param('slug') slug: string,
  ): Promise<OrganizationResponseDto> {
    return this.organizationsService.findOne(
      { by: 'slug', value: slug },
      user.id,
    );
  }

  @Patch(':slug')
  public async update(
    @CurrentUser() user: User,
    @Param('slug') slug: string,
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.update(
      { by: 'slug', value: slug },
      user.id,
      dto,
    );
  }

  @Delete(':slug')
  public async delete(@CurrentUser() user: User, @Param('slug') slug: string) {
    return this.organizationsService.delete(
      { by: 'slug', value: slug },
      user.id,
    );
  }

  @Get(':slug/members')
  public async findMembers(
    @CurrentUser() user: User,
    @Param('slug') slug: string,
  ): Promise<FindMembersResponseDto> {
    return this.organizationsService.findMembers(
      { by: 'slug', value: slug },
      user.id,
    );
  }

  @Post(':slug/members')
  public async addMember(
    @CurrentUser() user: User,
    @Param('slug') slug: string,
    @Body() dto: AddMemberDto,
  ) {
    return this.organizationsService.addMember(
      { by: 'slug', value: slug },
      user.id,
      dto,
    );
  }

  @Delete(':slug/members/:userId')
  public async removeMember(
    @CurrentUser() user: User,
    @Param() params: MemberUserIdParamDto,
  ) {
    return this.organizationsService.removeMember(
      { by: 'slug', value: params.slug },
      user.id,
      params.userId,
    );
  }

  @Patch(':slug/members/:userId/role')
  public async updateMemberRole(
    @CurrentUser() user: User,
    @Param() params: MemberUserIdParamDto,
    @Body() dto: MemberRoleDto,
  ) {
    return this.organizationsService.updateMemberRole(
      { by: 'slug', value: params.slug },
      user.id,
      params.userId,
      dto.role,
    );
  }
}
