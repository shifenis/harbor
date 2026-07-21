import { z } from "zod";

export const signInEmailSchema = z.object({
	email: z.email(),
	password: z.string().min(8)
});

export type SignInEmailInput = z.infer<typeof signInEmailSchema>;

export const sessionUserSchema = z.object({
	id: z.string(),
	email: z.email(),
	name: z.string().nullable()
});

export type SessionUser = z.infer<typeof sessionUserSchema>;

export const authSessionSchema = z.object({
	user: sessionUserSchema,
	session: z.object({
		id: z.string(),
		expiresAt: z.string()
	})
});

export type AuthSession = z.infer<typeof authSessionSchema>;

export const signInEmailResponseSchema = z.object({
	ok: z.literal(true),
	user: sessionUserSchema
});

export type SignInEmailResponse = z.infer<typeof signInEmailResponseSchema>;

export const logoutResponseSchema = z.object({
	ok: z.literal(true)
});

export type LogoutResponse = z.infer<typeof logoutResponseSchema>;
