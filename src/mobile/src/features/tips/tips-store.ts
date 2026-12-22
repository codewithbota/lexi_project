// LEX-93: remembers which one-time tips the user has already seen.
// Stored on the phone (AsyncStorage): no database change, works offline.
// The storage is passed in, so the logic is tested with a fake storage.

export type TipId = 'pasteText' | 'reader';

export const ALL_TIPS: TipId[] = ['pasteText', 'reader'];

/** The part of AsyncStorage we use. */
export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  multiRemove(keys: string[]): Promise<void>;
};

const PREFIX = 'lexi.tips.seen.';

export const tipKey = (id: TipId) => `${PREFIX}${id}`;

export async function hasSeenTip(storage: KeyValueStorage, id: TipId): Promise<boolean> {
  try {
    return (await storage.getItem(tipKey(id))) === '1';
  } catch {
    return true; // if the phone storage fails, do not block the screen with a tip
  }
}

export async function markTipSeen(storage: KeyValueStorage, id: TipId): Promise<void> {
  await storage.setItem(tipKey(id), '1');
}

/** "Show tips again": every tip appears once more. */
export async function resetTips(storage: KeyValueStorage): Promise<void> {
  await storage.multiRemove(ALL_TIPS.map(tipKey));
}
