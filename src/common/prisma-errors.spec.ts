import { Prisma } from '@prisma/client';
import {
  isRetryableWriteConflict,
  isTransientBrokerFailure,
} from './prisma-errors';

function known(code: string, message: string) {
  return new Prisma.PrismaClientKnownRequestError(message, {
    code,
    clientVersion: 'test',
  });
}

describe('prisma-errors', () => {
  it('retries P2034 write conflicts', () => {
    const err = known(
      'P2034',
      'Transaction failed due to a write conflict or a deadlock. Please retry your transaction',
    );
    expect(isRetryableWriteConflict(err)).toBe(true);
    expect(isTransientBrokerFailure(err)).toBe(true);
  });

  it('retries P2002 unique races', () => {
    const err = known('P2002', 'Unique constraint failed');
    expect(isRetryableWriteConflict(err)).toBe(true);
    expect(isTransientBrokerFailure(err)).toBe(true);
  });

  it('does not requeue validation errors', () => {
    expect(isTransientBrokerFailure(new Error('ZodError'))).toBe(false);
  });

  it('treats connection failures as transient', () => {
    expect(isTransientBrokerFailure(known('P1001', 'Cant reach database'))).toBe(
      true,
    );
  });
});
