import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Authenticated } from '../../common/decorators/authenticated.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  AddMemberDto,
  CreateOrganizationDto,
  IdParamDto,
  MemberRoleDto,
  MemberUserIdParamDto,
  UpdateOrganizationDto,
} from './organizations.dto';
import { OrganizationsService } from './organizations.service';
import type { User } from 'better-auth';
import { ApiBearerAuth } from '@nestjs/swagger';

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
  public async findAllForUser(@CurrentUser() user: User) {
    return this.organizationsService.findAllForUser(user.id);
  }

  @Get(':slug')
  public async findOneById(
    @CurrentUser() user: User,
    @Param('slug') slug: string,
  ) {
    return this.organizationsService.findOne(
      { by: 'slug', value: slug },
      user.id,
    );
  }

  @Patch(':id')
  public async update(
    @CurrentUser() user: User,
    @Param() params: IdParamDto,
    @Body() dto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.update(
      { by: 'id', value: params.id },
      user.id,
      dto,
    );
  }

  @Delete(':id')
  public async delete(@CurrentUser() user: User, @Param() params: IdParamDto) {
    return this.organizationsService.delete(
      { by: 'id', value: params.id },
      user.id,
    );
  }

  @Get(':slug/members')
  public async findMembers(
    @CurrentUser() user: User,
    @Param('slug') slug: string,
  ) {
    return this.organizationsService.findMembers(
      { by: 'slug', value: slug },
      user.id,
    );
  }

  @Post(':id/members')
  public async addMember(
    @CurrentUser() user: User,
    @Param() params: IdParamDto,
    @Body() dto: AddMemberDto,
  ) {
    return this.organizationsService.addMember(
      { by: 'id', value: params.id },
      user.id,
      dto,
    );
  }

  @Delete(':id/members/:userId')
  public async removeMember(
    @CurrentUser() user: User,
    @Param() params: MemberUserIdParamDto,
  ) {
    return this.organizationsService.removeMember(
      { by: 'id', value: params.id },
      user.id,
      params.userId,
    );
  }

  @Patch(':id/members/:userId/role')
  public async updateMemberRole(
    @CurrentUser() user: User,
    @Param() params: MemberUserIdParamDto,
    @Body() dto: MemberRoleDto,
  ) {
    return this.organizationsService.updateMemberRole(
      { by: 'id', value: params.id },
      user.id,
      params.userId,
      dto.role,
    );
  }
}
