// LEX-41: batching and progress, tested with a fake server (no internet needed).
import { describe, expect, it } from '@jest/globals';

import { type BatchOutcome, chunk, itemsToPrepare, runBatches } from '../notes-pipeline';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `h${i + 1}`);

describe('chunk', () => {
  it('splits 23 items into 10 + 10 + 3', () => {
    expect(chunk(ids(23)).map((b) => b.length)).toEqual([10, 10, 3]);
  });
  it('returns no batches for an empty list', () => {
    expect(chunk([])).toEqual([]);
  });
  it('rejects a size of 0', () => {
    expect(() => chunk(ids(3), 0)).toThrow();
  });
});

describe('runBatches', () => {
  it('sends 23 items as 3 requests and shows 10 / 23, 20 / 23, 23 / 23', async () => {
    const calls: number[] = [];
    const progress: string[] = [];
    const summary = await runBatches(
      ids(23),
      async (batch) => {
        calls.push(batch.length);
        return { kind: 'ok', readyIds: batch, failedIds: [] };
      },
      (s) => progress.push(`${s.done} / ${s.total}`),
    );
    expect(calls).toEqual([10, 10, 3]);
    expect(progress).toEqual(['10 / 23', '20 / 23', '23 / 23']);
    expect(summary.readyIds).toHaveLength(23);
  });

  it('keeps failed items so they can be tried again', async () => {
    const summary = await runBatches(
      ids(3),
      async (batch) => ({ kind: 'ok', readyIds: batch.slice(0, 2), failedIds: batch.slice(2) }),
      () => undefined,
    );
    expect(summary.failedIds).toEqual(['h3']);
  });

  it('marks the whole batch as failed on a network error and goes on', async () => {
    let call = 0;
    const summary = await runBatches(
      ids(15),
      async (batch): Promise<BatchOutcome> => (++call === 1 ? { kind: 'error' } : { kind: 'ok', readyIds: batch, failedIds: [] }),
      () => undefined,
    );
    expect(summary.failedIds).toHaveLength(10);
    expect(summary.readyIds).toHaveLength(5);
    expect(summary.done).toBe(15);
  });

  it('stops at the daily limit and sends nothing more', async () => {
    let call = 0;
    const summary = await runBatches(
      ids(25),
      async (batch): Promise<BatchOutcome> =>
        ++call === 2 ? { kind: 'stop', reason: 'daily_limit_reached' } : { kind: 'ok', readyIds: batch, failedIds: [] },
      () => undefined,
    );
    expect(call).toBe(2);
    expect(summary.stoppedBy).toBe('daily_limit_reached');
    expect(summary.done).toBe(10);
  });
});

describe('itemsToPrepare', () => {
  it('skips items that already have a ready note', () => {
    expect(itemsToPrepare(['a', 'b', 'c'], new Set(['b']))).toEqual(['a', 'c']);
  });
});
