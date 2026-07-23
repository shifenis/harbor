import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const organizationRoleSchema = z.enum(['owner', 'admin', 'member', 'client']);
export type OrganizationRole = z.infer<typeof organizationRoleSchema>;

export const createOrganizationSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().trim().min(2).regex(slugRegex).optional(),
});
export type CreateOrganizationDto = z.infer<typeof createOrganizationSchema>;

export const updateOrganizationSchema = createOrganizationSchema.partial();
export type UpdateOrganizationDto = z.infer<typeof updateOrganizationSchema>;

export const addMemberRoleSchema = z.enum(['owner', 'admin', 'member']);
export type AddMemberRole = z.infer<typeof addMemberRoleSchema>;

export const addMemberSchema = z.object({
  userId: z.string().min(1),
  role: addMemberRoleSchema,
});
export type AddMemberDto = z.infer<typeof addMemberSchema>;

export const memberRoleSchema = z.object({
  role: addMemberRoleSchema,
});
export type MemberRoleDto = z.infer<typeof memberRoleSchema>;

export const idParamSchema = z.object({
  id: z.uuid(),
});
export type IdParamDto = z.infer<typeof idParamSchema>;

export const memberUserIdParamSchema = z.object({
  id: z.uuid(),
  userId: z.string().min(1),
});
export type MemberUserIdParamDto = z.infer<typeof memberUserIdParamSchema>;
