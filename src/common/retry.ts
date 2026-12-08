import { isRetryableWriteConflict } from './prisma-errors';

export type RetryOptions = {
  maxAttempts: number;
  baseDelayMs: number;
  onRetry?: () => void;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Bounded retries with jitter for optimistic / concurrent write conflicts. */
export async function withWriteRetry<T>(
  run: () => Promise<T>,
  options: RetryOptions,
): Promise<T> {
  let attempt = 0;
  for (;;) {
    attempt += 1;
    try {
      return await run();
    } catch (err) {
      if (!isRetryableWriteConflict(err) || attempt >= options.maxAttempts) {
        throw err;
      }
      options.onRetry?.();
      const jitter = Math.floor(Math.random() * options.baseDelayMs);
      await sleep(options.baseDelayMs * attempt + jitter);
    }
  }
}
