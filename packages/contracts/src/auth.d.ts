import { z } from "zod";
export declare const signInEmailSchema: z.ZodObject<{
    email: z.ZodEmail;
    password: z.ZodString;
}, z.core.$strip>;
export type SignInEmailInput = z.infer<typeof signInEmailSchema>;
export declare const sessionUserSchema: z.ZodObject<{
    id: z.ZodString;
    email: z.ZodEmail;
    name: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export type SessionUser = z.infer<typeof sessionUserSchema>;
export declare const authSessionSchema: z.ZodObject<{
    user: z.ZodObject<{
        id: z.ZodString;
        email: z.ZodEmail;
        name: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    session: z.ZodObject<{
        id: z.ZodString;
        expiresAt: z.ZodString;
    }, z.core.$strip>;
}, z.core.$strip>;
export type AuthSession = z.infer<typeof authSessionSchema>;
export declare const signInEmailResponseSchema: z.ZodObject<{
    user: z.ZodObject<{
        id: z.ZodString;
        email: z.ZodEmail;
        name: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>;
    token: z.ZodJWT;
}, z.core.$strip>;
export type SignInEmailResponse = z.infer<typeof signInEmailResponseSchema>;
export declare const logoutResponseSchema: z.ZodObject<{
    ok: z.ZodLiteral<true>;
}, z.core.$strip>;
export type LogoutResponse = z.infer<typeof logoutResponseSchema>;
export declare const jwkSchema: z.ZodObject<{
    kty: z.ZodString;
    kid: z.ZodString;
    crv: z.ZodOptional<z.ZodString>;
    alg: z.ZodOptional<z.ZodString>;
    use: z.ZodOptional<z.ZodString>;
    x: z.ZodOptional<z.ZodString>;
    y: z.ZodOptional<z.ZodString>;
    n: z.ZodOptional<z.ZodString>;
    e: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const jwksResponseSchema: z.ZodObject<{
    keys: z.ZodArray<z.ZodObject<{
        kty: z.ZodString;
        kid: z.ZodString;
        crv: z.ZodOptional<z.ZodString>;
        alg: z.ZodOptional<z.ZodString>;
        use: z.ZodOptional<z.ZodString>;
        x: z.ZodOptional<z.ZodString>;
        y: z.ZodOptional<z.ZodString>;
        n: z.ZodOptional<z.ZodString>;
        e: z.ZodOptional<z.ZodString>;
    }, z.core.$strip>>;
}, z.core.$strip>;
export type JwksResponse = z.infer<typeof jwksResponseSchema>;
