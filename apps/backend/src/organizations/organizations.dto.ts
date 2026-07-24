import { createZodDto } from 'nestjs-zod';
import {
  createOrganizationSchema,
  updateOrganizationSchema,
  addMemberSchema,
  memberRoleSchema,
  idParamSchema,
  memberUserIdParamSchema,
  organizationResponseSchema,
} from '@repo/contracts';

export class CreateOrganizationDto extends createZodDto(
  createOrganizationSchema,
) {}
export class UpdateOrganizationDto extends createZodDto(
  updateOrganizationSchema,
) {}
export class AddMemberDto extends createZodDto(addMemberSchema) {}
export class MemberRoleDto extends createZodDto(memberRoleSchema) {}
export class IdParamDto extends createZodDto(idParamSchema) {}
export class MemberUserIdParamDto extends createZodDto(
  memberUserIdParamSchema,
) {}

import {
  organizationMemberResponseSchema,
  findMembersResponseSchema,
} from '@repo/contracts';

export class OrganizationMemberResponseDto extends createZodDto(
  organizationMemberResponseSchema,
) {}

export class FindMembersResponseDto extends createZodDto(
  findMembersResponseSchema,
) {}

export class OrganizationResponseDto extends createZodDto(organizationResponseSchema) {}
