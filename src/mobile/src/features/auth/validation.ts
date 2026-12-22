// LEX-33: checks for the login and sign-up forms.
// Pure functions (no screens, no network), so they are easy to unit test.
import { en } from '@/i18n/en';

export const PASSWORD_MIN_LENGTH = 8;
export const NAME_MAX_LENGTH = 50; // same limit as profiles.display_name in the database

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns an error message, or null when the email is fine. */
export function validateEmail(email: string): string | null {
  const value = email.trim();
  if (value.length === 0) return en.validation.emailRequired;
  if (!EMAIL_PATTERN.test(value)) return en.validation.emailInvalid;
  return null;
}

/** Returns an error message, or null when the password is fine. */
export function validatePassword(password: string): string | null {
  if (password.length === 0) return en.validation.passwordRequired;
  if (password.length < PASSWORD_MIN_LENGTH) return en.validation.passwordTooShort;
  return null;
}

/** The name is optional; only its length is checked. */
export function validateName(name: string): string | null {
  if (name.trim().length > NAME_MAX_LENGTH) return en.validation.nameTooLong;
  return null;
}
