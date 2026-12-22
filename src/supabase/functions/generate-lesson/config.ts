// LEX-28 / LEX-29: all limits of the AI pipeline in one place.
// Every number here has a written reason in the technical design; change it here only.

/** Items sent to the AI in one request. Measured in calibration: 10 items took 7.6-23.7 s. */
export const BATCH_SIZE = 10;

/** AI items one user may process per day. 150 = 3 full lessons of 50; 15 users x 15 requests = 225 of 500 free requests. */
export const DAILY_LIMIT = 150;

/** Extra attempts after the first one, for items with invalid JSON or a failed request. */
export const MAX_RETRIES = 2;

/** Seconds to wait for one AI answer before giving up on that attempt. */
export const REQUEST_TIMEOUT_MS = 60_000;

/** Model id from Google AI Studio. Can be changed without code changes via the GEMINI_MODEL secret. */
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

/** Saved with every note, so we know which prompt produced it. */
export const PROMPT_VERSION = 'v3';

/** Maximum length of the text and sentence sent to the AI (same limits as the highlights table). */
export const MAX_ITEM_LENGTH = 200;
export const MAX_SENTENCE_LENGTH = 1000;
