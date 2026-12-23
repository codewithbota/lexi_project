// LEX-38: SM-2 scheduler tests.
import { describe, expect, it } from '@jest/globals';

import { MIN_EASE, nextReviewDate, nextState, type Rating, START_STATE, toDateString } from '../sm2';

function answer(ratings: Rating[]) {
  return ratings.reduce((state, rating) => nextState(state, rating), START_STATE);
}

describe('nextState', () => {
  it('Know three times: 1 day, 6 days, then 6 × 2.7 = 16 days', () => {
    expect(answer(['know']).intervalDays).toBe(1);
    expect(answer(['know', 'know']).intervalDays).toBe(6);
    expect(answer(['know', 'know', 'know']).intervalDays).toBe(16);
  });

  it('Know raises the ease by 0.1', () => {
    expect(nextState(START_STATE, 'know').easeFactor).toBe(2.6);
  });

  it('Hard keeps the word moving but lowers the ease by 0.14', () => {
    const state = nextState(START_STATE, 'hard');
    expect(state.intervalDays).toBe(1);
    expect(state.repetitions).toBe(1);
    expect(state.easeFactor).toBe(2.36);
  });

  it("Don't know starts again: tomorrow, repetitions 0, ease down by 0.54", () => {
    const learned = answer(['know', 'know', 'know']);
    const forgot = nextState(learned, 'dont_know');
    expect(forgot.intervalDays).toBe(1);
    expect(forgot.repetitions).toBe(0);
    expect(forgot.easeFactor).toBe(round(learned.easeFactor - 0.54));
  });

  it('the ease never goes below 1.3', () => {
    const state = answer(['dont_know', 'dont_know', 'dont_know', 'dont_know', 'dont_know']);
    expect(state.easeFactor).toBe(MIN_EASE);
  });

  it('a later interval grows by the ease: Hard after 6 days gives 6 × ease', () => {
    const before = answer(['know', 'know']);
    expect(nextState(before, 'hard').intervalDays).toBe(Math.round(6 * before.easeFactor));
  });
});

describe('dates', () => {
  it('formats the local date with zeros', () => {
    expect(toDateString(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
  it('adds days across the end of the year', () => {
    expect(nextReviewDate(6, new Date(2026, 11, 28, 22, 0))).toBe('2027-01-03');
  });
  it('interval 0 means today', () => {
    expect(nextReviewDate(0, new Date(2026, 11, 24, 1, 0))).toBe('2026-12-24');
  });
});

function round(value: number) {
  return Math.round(value * 100) / 100;
}
