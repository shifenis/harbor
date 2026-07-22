// auth.types.ts
import { auth } from './auth.config';
export type AuthInstance = typeof auth;
export type SignUpEmailBody =
  AuthInstance['api']['signUpEmail']['options']['metadata']['$Infer']['body'];
export const signUpEmailSchema = auth.api.signUpEmail.options.body;
export const AUTH_INJECT_TOKEN = 'AUTH';
