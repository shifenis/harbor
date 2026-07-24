import { createZodDto } from 'nestjs-zod';
import {
  idParamSchema,
  addMemberSchema,
  memberRoleSchema,
  createOrganizationSchema,
  memberUserIdParamSchema,
  updateOrganizationSchema,
  findMembersResponseSchema,
  organizationResponseSchema,
  organizationMemberResponseSchema,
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

export class OrganizationMemberResponseDto extends createZodDto(
  organizationMemberResponseSchema,
) {}

export class FindMembersResponseDto extends createZodDto(
  findMembersResponseSchema,
) {}
export class OrganizationResponseDto extends createZodDto(
  organizationResponseSchema,
) {}
