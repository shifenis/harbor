import { z } from "zod";
export const signInEmailSchema = z.object({
    email: z.email(),
    password: z.string().min(8)
});
export const sessionUserSchema = z.object({
    id: z.string(),
    email: z.email(),
    name: z.string().nullable()
});
export const authSessionSchema = z.object({
    user: sessionUserSchema,
    session: z.object({
        id: z.string(),
        expiresAt: z.string()
    })
});
export const signInEmailResponseSchema = z.object({
    user: sessionUserSchema,
    token: z.jwt()
});
export const logoutResponseSchema = z.object({
    ok: z.literal(true)
});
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
//# sourceMappingURL=auth.js.map