// LEX-33: turns Supabase error codes into short messages for the user.
import { en } from '@/i18n/en';

type ErrorLike = { code?: string; message?: string; status?: number } | null | undefined;

export function toAuthMessage(error: ErrorLike): string {
  if (!error) return en.errors.unknown;

  switch (error.code) {
    case 'invalid_credentials':
      return en.errors.wrongCredentials;
    case 'user_already_exists':
    case 'email_exists':
      return en.errors.emailTaken;
    case 'email_not_confirmed':
      return en.errors.emailNotConfirmed;
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return en.errors.tooManyRequests;
    case 'weak_password':
      return en.validation.passwordTooShort;
  }

  if (error.status === 429) return en.errors.tooManyRequests;
  if (error.message?.toLowerCase().includes('network')) return en.errors.network;
  return en.errors.unknown;
}
