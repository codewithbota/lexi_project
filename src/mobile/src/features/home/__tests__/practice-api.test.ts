// LEX-94: the date used to count words due today.
import { describe, expect, it, jest } from '@jest/globals';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

import { localDate } from '../practice-api';

describe('localDate', () => {
  it('pads month and day with zeros', () => {
    expect(localDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
  it('uses the local day, not UTC', () => {
    expect(localDate(new Date(2026, 11, 24, 23, 30))).toBe('2026-12-24');
  });
});
