export type SyncStatus = { pending: boolean; failures: number };

/** A write confirmed faster than this is not worth mentioning. */
const PENDING_AFTER_MS = 2000;

/** `wait` resolves once the server has answered every write made before the call. */
export function syncTracker(wait: () => Promise<void>, emit: (status: SyncStatus) => void) {
  let status: SyncStatus = { pending: false, failures: 0 };
  let latest = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const update = (patch: Partial<SyncStatus>) => {
    status = { ...status, ...patch };
    emit(status);
  };
  return {
    status: () => status,
    /** Call after every write, and once at start for writes left from last time. */
    track() {
      const mine = ++latest;
      timer ??= setTimeout(() => update({ pending: true }), PENDING_AFTER_MS);
      wait().then(() => {
        if (mine !== latest) return;
        clearTimeout(timer);
        timer = undefined;
        if (status.pending) update({ pending: false });
      }, () => {});
    },
    fail() {
      update({ failures: status.failures + 1 });
    },
  };
}
