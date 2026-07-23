import { BetterAuthError } from 'better-auth';

export const isBetterAuthErrorResponse = (
  response: Object,
): response is BetterAuthError => {
  return response.hasOwnProperty('code');
};
