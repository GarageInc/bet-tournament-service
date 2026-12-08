import { Prisma } from '@prisma/client';

/** Prisma / Postgres conflicts that are safe to retry at the app layer. */
export function isRetryableWriteConflict(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return (
      err.code === 'P2034' || // write conflict / deadlock
      err.code === 'P2002' // unique violation under concurrent insert
    );
  }
  const text = err instanceof Error ? err.message : String(err);
  return (
    text.includes('could not serialize') ||
    text.includes('serialization failure') ||
    text.includes('write conflict') ||
    text.includes('deadlock')
  );
}

/** Broker-level: requeue only when another attempt may succeed soon. */
export function isTransientBrokerFailure(err: unknown): boolean {
  if (isRetryableWriteConflict(err)) {
    return true;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return err.code === 'P1001' || err.code === 'P1017';
  }
  const text = err instanceof Error ? err.message : String(err);
  return (
    text.includes('ECONNREFUSED') ||
    text.includes('ECONNRESET') ||
    text.includes('timeout') ||
    text.includes('Timed out')
  );
}
