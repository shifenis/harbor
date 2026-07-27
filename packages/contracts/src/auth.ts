import { z } from "zod";

export const signInEmailSchema = z.object({
	email: z.email(),
	password: z.string().min(8)
});

export type SignInEmailInput = z.infer<typeof signInEmailSchema>;

export const appUserTypeSchema = z.enum(["consulee", "client"]);

export type AppUserType = z.infer<typeof appUserTypeSchema>;

export const meResponseSchema = z.object({
	id: z.string(),
	name: z.string().nullable(),
	type: appUserTypeSchema
});

export type MeResponse = z.infer<typeof meResponseSchema>;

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
	user: sessionUserSchema,
	token: z.jwt()
});

export type SignInEmailResponse = z.infer<typeof signInEmailResponseSchema>;

export const logoutResponseSchema = z.object({
	ok: z.literal(true)
});

export type LogoutResponse = z.infer<typeof logoutResponseSchema>;

export const jwkSchema = z.object({
	kty: z.string(),
	kid: z.string(),
	crv: z.string().optional(),
	alg: z.string().optional(),
	use: z.string().optional(),
	x: z.string().optional(),
	y: z.string().optional(),
	n: z.string().optional(),
	e: z.string().optional()
});

export const jwksResponseSchema = z.object({
	keys: z.array(jwkSchema)
});

export type JwksResponse = z.infer<typeof jwksResponseSchema>;
