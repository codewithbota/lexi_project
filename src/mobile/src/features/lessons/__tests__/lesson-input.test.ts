// LEX-36: unit tests for the Paste text rules. Run with: npm test
import { describe, expect, it } from '@jest/globals';

import { checkLessonInput, formatCounter, keepFirst, normalizeText } from '../lesson-input';
import { TEXT_MAX_LENGTH } from '@/constants/limits';
import { en } from '@/i18n/en';

describe('normalizeText', () => {
  it('turns Windows line breaks into \\n and trims the ends', () => {
    expect(normalizeText('  One.\r\nTwo.\rThree.  ')).toBe('One.\nTwo.\nThree.');
  });
});

describe('checkLessonInput', () => {
  it('allows saving a titled text within the limit', () => {
    const check = checkLessonInput('My article', 'Some text.', true);
    expect(check.canSave).toBe(true);
    expect(check.titleError).toBeNull();
    expect(check.textError).toBeNull();
  });

  it('does not show "required" errors while the user is still typing', () => {
    const check = checkLessonInput('', '', false);
    expect(check.titleError).toBeNull();
    expect(check.textError).toBeNull();
    expect(check.canSave).toBe(false);
  });

  it('shows "required" errors after pressing Save', () => {
    const check = checkLessonInput('  ', '   ', true);
    expect(check.titleError).toBe(en.lessons.titleRequired);
    expect(check.textError).toBe(en.lessons.textRequired);
  });

  it('accepts exactly 100,000 characters', () => {
    const check = checkLessonInput('Long', 'a'.repeat(TEXT_MAX_LENGTH), true);
    expect(check.canSave).toBe(true);
    expect(check.overBy).toBe(0);
  });

  it('blocks 100,001 characters and says by how much (LEX-36 acceptance)', () => {
    const check = checkLessonInput('Long', 'a'.repeat(TEXT_MAX_LENGTH + 250), false);
    expect(check.canSave).toBe(false);
    expect(check.overBy).toBe(250);
    expect(check.textError).toBe(en.lessons.textTooLong(250));
  });

  it('counts characters after normalizing (Windows line breaks count once)', () => {
    expect(checkLessonInput('T', 'a\r\nb', false).length).toBe(3);
  });

  it('rejects a title longer than 200 characters', () => {
    expect(checkLessonInput('t'.repeat(201), 'text', false).titleError).toBe(en.lessons.titleTooLong);
  });
});

describe('keepFirst', () => {
  it('returns a short text unchanged', () => {
    expect(keepFirst('Short text.', 100)).toBe('Short text.');
  });

  it('ends after the last full sentence inside the limit', () => {
    const text = 'x'.repeat(93) + '. Next sentence is cut here.';
    expect(keepFirst(text, 100)).toBe('x'.repeat(93) + '.');
  });

  it('never ends in the middle of a word', () => {
    const text = 'word '.repeat(30_000); // 150,000 characters, no sentence ends
    const result = keepFirst(text);
    expect(result.length).toBeLessThanOrEqual(TEXT_MAX_LENGTH);
    expect(result.endsWith('word')).toBe(true);
  });

  it('always fits the limit', () => {
    expect(keepFirst('x'.repeat(TEXT_MAX_LENGTH + 10)).length).toBe(TEXT_MAX_LENGTH);
  });
});

describe('formatCounter', () => {
  it('groups thousands with spaces', () => {
    expect(formatCounter(12_340)).toBe('12 340 / 100 000');
    expect(formatCounter(0)).toBe('0 / 100 000');
  });
});
