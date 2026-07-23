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
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { OrganizationsService } from './organizations.service';
import {
  createOrganizationSchema,
  type CreateOrganizationDto,
  idParamSchema,
  type IdParamDto,
  updateOrganizationSchema,
  type UpdateOrganizationDto,
  addMemberSchema,
  type AddMemberDto,
  memberUserIdParamSchema,
  type MemberUserIdParamDto,
  memberRoleSchema,
  type MemberRoleDto,
} from '@repo/contracts';

@Authenticated()
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  public async create(
    @CurrentUser() user,
    @Body(new ZodValidationPipe(createOrganizationSchema))
    dto: CreateOrganizationDto,
  ) {
    return this.organizationsService.create(user.id, dto);
  }

  @Get()
  public async findAllForUser(@CurrentUser() user) {
    return this.organizationsService.findAllForUser(user.id);
  }

  @Get(':id')
  public async findOneById(
    @CurrentUser() user,
    @Param(new ZodValidationPipe(idParamSchema)) params: IdParamDto,
  ) {
    return this.organizationsService.findOneById(params.id, user.id);
  }

  @Patch(':id')
  public async update(
    @CurrentUser() user,
    @Param(new ZodValidationPipe(idParamSchema)) params: IdParamDto,
    @Body(new ZodValidationPipe(updateOrganizationSchema))
    dto: UpdateOrganizationDto,
  ) {
    return this.organizationsService.update(params.id, user.id, dto);
  }

  @Delete(':id')
  public async delete(
    @CurrentUser() user,
    @Param(new ZodValidationPipe(idParamSchema)) params: IdParamDto,
  ) {
    return this.organizationsService.delete(params.id, user.id);
  }

  @Post(':id/members')
  public async addMember(
    @CurrentUser() user,
    @Param(new ZodValidationPipe(idParamSchema)) params: IdParamDto,
    @Body(new ZodValidationPipe(addMemberSchema)) dto: AddMemberDto,
  ) {
    return this.organizationsService.addMember(params.id, user.id, dto);
  }

  @Delete(':id/members/:userId')
  public async removeMember(
    @CurrentUser() user,
    @Param(new ZodValidationPipe(memberUserIdParamSchema))
    params: MemberUserIdParamDto,
  ) {
    return this.organizationsService.removeMember(
      params.id,
      user.id,
      params.userId,
    );
  }

  @Patch(':id/members/:userId/role')
  public async updateMemberRole(
    @CurrentUser() user,
    @Param(new ZodValidationPipe(memberUserIdParamSchema))
    params: MemberUserIdParamDto,
    @Body(new ZodValidationPipe(memberRoleSchema)) dto: MemberRoleDto,
  ) {
    return this.organizationsService.updateMemberRole(
      params.id,
      user.id,
      params.userId,
      dto.role,
    );
  }
}
