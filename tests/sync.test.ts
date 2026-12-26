import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { syncTracker, type SyncStatus } from '../src/data/syncStatus';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

function setup() {
  const waits: (() => void)[] = [];
  const seen: SyncStatus[] = [];
  const tracker = syncTracker(() => new Promise<void>((done) => { waits.push(done); }), (s) => seen.push(s));
  return { tracker, waits, seen };
}

test('a write the server confirms quickly is never reported', async () => {
  const { tracker, waits, seen } = setup();
  tracker.track();
  waits[0]();
  await vi.advanceTimersByTimeAsync(5000);
  expect(seen).toEqual([]);
});
test('a slow write is pending until the newest one is confirmed', async () => {
  const { tracker, waits, seen } = setup();
  tracker.track();
  await vi.advanceTimersByTimeAsync(2000);
  tracker.track();
  waits[0]();
  await vi.advanceTimersByTimeAsync(0);
  expect(tracker.status().pending).toBe(true);
  waits[1]();
  await vi.advanceTimersByTimeAsync(0);
  expect(seen).toEqual([{ pending: true, failures: 0 }, { pending: false, failures: 0 }]);
});
test('every failure is counted', () => {
  const { tracker, seen } = setup();
  tracker.fail();
  tracker.fail();
  expect(seen.at(-1)).toEqual({ pending: false, failures: 2 });
});
