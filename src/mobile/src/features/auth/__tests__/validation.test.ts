// LEX-33: unit tests for the form checks and error messages. Run with: npm test
import { describe, expect, it } from '@jest/globals';

import { toAuthMessage } from '../auth-errors';
import { validateEmail, validateName, validatePassword } from '../validation';
import { en } from '@/i18n/en';

describe('validateEmail', () => {
  it('accepts a normal email', () => {
    expect(validateEmail('kamila@mail.com')).toBeNull();
  });

  it('ignores spaces around the email', () => {
    expect(validateEmail('  kamila@mail.com  ')).toBeNull();
  });

  it('rejects an empty email', () => {
    expect(validateEmail('')).toBe(en.validation.emailRequired);
  });

  it('rejects an email without @ or domain', () => {
    expect(validateEmail('kamila')).toBe(en.validation.emailInvalid);
    expect(validateEmail('kamila@mail')).toBe(en.validation.emailInvalid);
  });
});

describe('validatePassword', () => {
  it('accepts 8 characters', () => {
    expect(validatePassword('12345678')).toBeNull();
  });

  it('rejects 7 characters', () => {
    expect(validatePassword('1234567')).toBe(en.validation.passwordTooShort);
  });

  it('rejects an empty password', () => {
    expect(validatePassword('')).toBe(en.validation.passwordRequired);
  });
});

describe('validateName', () => {
  it('accepts an empty name (the name is optional)', () => {
    expect(validateName('')).toBeNull();
  });

  it('rejects a name longer than 50 characters', () => {
    expect(validateName('a'.repeat(51))).toBe(en.validation.nameTooLong);
  });
});

describe('toAuthMessage', () => {
  it('shows "Wrong email or password" for wrong login data', () => {
    expect(toAuthMessage({ code: 'invalid_credentials' })).toBe(en.errors.wrongCredentials);
  });

  it('shows a message when the email is already registered', () => {
    expect(toAuthMessage({ code: 'user_already_exists' })).toBe(en.errors.emailTaken);
  });

  it('shows a general message for unknown errors', () => {
    expect(toAuthMessage({ code: 'something_new' })).toBe(en.errors.unknown);
  });
});
