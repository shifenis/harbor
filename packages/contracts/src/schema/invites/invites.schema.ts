import z from "zod";

export const createInviteSchema = z.object({
  email: z.email().trim().nonoptional(),
  organizationId: z.uuid().nonoptional(),
});


export const validateInviteSchema = z.object({
  token: z.string().trim().nonempty(),
  inviteId: z.uuid().nonoptional(),
});

export const registerInviteSchema = z.object({
  inviteId: z.uuid().nonoptional(),
  token: z.string().trim().nonempty(),
  name: z.string().trim().min(1),
  password: z.string().min(8),
});

export type RegisterInviteInput = z.infer<typeof registerInviteSchema>;