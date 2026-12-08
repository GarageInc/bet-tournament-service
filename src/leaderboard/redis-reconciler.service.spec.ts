import { MetricsService } from '../metrics/metrics.service';
import { RedisReconcilerService } from './redis-reconciler.service';
import { RedisLeaderboardRankStore } from './redis-leaderboard-rank.store';

describe('RedisReconcilerService', () => {
  it('rebuilds and records metrics when cardinality drifts', async () => {
    const metrics = new MetricsService();
    const rebuild = jest.fn(async () => undefined);
    const ranks = {
      cardinality: jest.fn(async () => 2),
      rebuild,
    } as unknown as RedisLeaderboardRankStore;
    Object.setPrototypeOf(ranks, RedisLeaderboardRankStore.prototype);

    const prisma = {
      playerScore: {
        count: jest.fn(async () => 5),
        findMany: jest.fn(async () => [
          { playerId: 'a', points: 1n },
          { playerId: 'b', points: 2n },
        ]),
      },
    };

    const svc = new RedisReconcilerService(
      { get: () => 'redis://localhost' } as never,
      prisma as never,
      ranks,
      metrics,
    );

    await svc.reconcile();

    expect(rebuild).toHaveBeenCalledTimes(1);
    const snap = metrics.snapshot();
    expect(snap.counters.redisDriftDetected).toBe(1);
    expect(snap.counters.redisRebuilds).toBe(1);
  });

  it('skips rebuild when counts match', async () => {
    const metrics = new MetricsService();
    const rebuild = jest.fn(async () => undefined);
    const ranks = {
      cardinality: jest.fn(async () => 3),
      rebuild,
    } as unknown as RedisLeaderboardRankStore;
    Object.setPrototypeOf(ranks, RedisLeaderboardRankStore.prototype);

    const prisma = {
      playerScore: {
        count: jest.fn(async () => 3),
        findMany: jest.fn(),
      },
    };

    const svc = new RedisReconcilerService(
      { get: () => 'redis://localhost' } as never,
      prisma as never,
      ranks,
      metrics,
    );

    await svc.reconcile();
    expect(rebuild).not.toHaveBeenCalled();
    expect(metrics.snapshot().counters.redisDriftDetected).toBe(0);
  });
});
