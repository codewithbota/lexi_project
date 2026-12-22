// LEX-93: unit tests for "show each tip only once". A fake storage replaces the phone storage.
import { describe, expect, it } from '@jest/globals';

import { ALL_TIPS, hasSeenTip, type KeyValueStorage, markTipSeen, resetTips, tipKey } from '../tips-store';

function fakeStorage(): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      data.set(key, value);
    },
    multiRemove: async (keys) => {
      keys.forEach((key) => data.delete(key));
    },
  };
}

describe('one-time tips', () => {
  it('a new user has not seen any tip', async () => {
    const storage = fakeStorage();
    for (const id of ALL_TIPS) expect(await hasSeenTip(storage, id)).toBe(false);
  });

  it('after "Got it" the tip is not shown again', async () => {
    const storage = fakeStorage();
    await markTipSeen(storage, 'pasteText');
    expect(await hasSeenTip(storage, 'pasteText')).toBe(true);
  });

  it('seeing one tip does not hide the others', async () => {
    const storage = fakeStorage();
    await markTipSeen(storage, 'pasteText');
    expect(await hasSeenTip(storage, 'reader')).toBe(false);
  });

  it('"Show tips again" brings back every tip', async () => {
    const storage = fakeStorage();
    await markTipSeen(storage, 'pasteText');
    await markTipSeen(storage, 'reader');
    await resetTips(storage);
    for (const id of ALL_TIPS) expect(await hasSeenTip(storage, id)).toBe(false);
  });

  it('if the phone storage fails, the screen is not blocked by a tip', async () => {
    const broken: KeyValueStorage = {
      getItem: () => Promise.reject(new Error('storage error')),
      setItem: () => Promise.resolve(),
      multiRemove: () => Promise.resolve(),
    };
    expect(await hasSeenTip(broken, 'reader')).toBe(true);
  });

  it('keys have one clear prefix in the phone storage', () => {
    expect(tipKey('reader')).toBe('lexi.tips.seen.reader');
  });
});
