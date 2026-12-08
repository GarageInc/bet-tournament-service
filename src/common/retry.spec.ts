import { Prisma } from '@prisma/client';
import { withWriteRetry } from './retry';

describe('withWriteRetry', () => {
  it('retries P2034 then succeeds', async () => {
    let attempts = 0;
    const retries: number[] = [];
    const result = await withWriteRetry(
      async () => {
        attempts += 1;
        if (attempts < 3) {
          throw new Prisma.PrismaClientKnownRequestError('conflict', {
            code: 'P2034',
            clientVersion: 'test',
          });
        }
        return 'ok';
      },
      {
        maxAttempts: 5,
        baseDelayMs: 1,
        onRetry: () => retries.push(attempts),
      },
    );
    expect(result).toBe('ok');
    expect(attempts).toBe(3);
    expect(retries).toEqual([1, 2]);
  });

  it('does not retry permanent errors', async () => {
    await expect(
      withWriteRetry(
        async () => {
          throw new Error('ZodError');
        },
        { maxAttempts: 5, baseDelayMs: 1 },
      ),
    ).rejects.toThrow('ZodError');
  });

  it('stops after maxAttempts', async () => {
    let attempts = 0;
    await expect(
      withWriteRetry(
        async () => {
          attempts += 1;
          throw new Prisma.PrismaClientKnownRequestError('conflict', {
            code: 'P2002',
            clientVersion: 'test',
          });
        },
        { maxAttempts: 3, baseDelayMs: 1 },
      ),
    ).rejects.toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
    expect(attempts).toBe(3);
  });
});
