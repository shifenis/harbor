import { createZodDto } from 'nestjs-zod';
import {
  createOrganizationSchema,
  updateOrganizationSchema,
  addMemberSchema,
  memberRoleSchema,
  idParamSchema,
  memberUserIdParamSchema,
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
