import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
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
  UpdateOrganizationDto,
} from './organizations.dto';
import { OrganizationsService } from './organizations.service';

@ApiBearerAuth('Bearer')
@Authenticated()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create organization',
    description: 'Create a new organization',
  })
  public async create(
    @CurrentUser() user: User,
    @Body() dto: CreateOrganizationDto,
  ) {
    return this.organizationsService.create(user.id, dto);
  }

  // TODO: add pagination to this endpoint
  @Get()
  @ApiOperation({
    summary: 'Get all organizations',
    description: 'Get all organizations for the current user',
  })
  public async findAllForUser(
    @CurrentUser() user: User,
  ): Promise<OrganizationResponseDto[]> {
    return this.organizationsService.findAllForUser(user.id);
  }

  @Get(':slug')
  @ApiOperation({
    summary: 'Get organization',
    description: 'Get organization details by slug for the current user',
  })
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
  @ApiOperation({
    summary: 'Update organization',
    description: 'Update organization details by slug for the current user',
  })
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
  @ApiOperation({
    summary: 'Delete organization',
    description: 'Delete organization by slug for the current user',
  })
  public async delete(@CurrentUser() user: User, @Param('slug') slug: string) {
    return this.organizationsService.delete(
      { by: 'slug', value: slug },
      user.id,
    );
  }

  @Get(':slug/members')
  @ApiOperation({
    summary: 'Get organization members',
    description:
      'Get all members of an organization by slug for the current user',
  })
  public async findMembers(
    @CurrentUser() user: User,
    @Param('slug') slug: string,
  ): Promise<FindMembersResponseDto> {
    const members = await this.organizationsService.findMembers(
      { by: 'slug', value: slug },
      user.id,
    );
    return members;
  }

  @Post(':slug/members')
  @ApiOperation({
    summary: 'Add organization member',
    description:
      'Add a new member to an organization by slug for the current user',
  })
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
  @ApiOperation({
    summary: 'Remove organization member',
    description:
      'Remove a member from an organization by slug for the current user',
  })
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
  @ApiOperation({
    summary: 'Update organization member role',
    description:
      'Update the role of a member in an organization by slug for the current user',
  })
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
