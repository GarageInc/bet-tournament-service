import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import Redis from 'ioredis';
import configuration from '../config/configuration';
import { MetricsModule } from '../metrics/metrics.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { PostgresLeaderboardRankStore } from './postgres-leaderboard-rank.store';
import { RedisLeaderboardRankStore } from './redis-leaderboard-rank.store';

const describeRedis =
  process.env.DATABASE_URL && process.env.REDIS_URL ? describe : describe.skip;

describeRedis('RedisLeaderboardRankStore', () => {
  let store: RedisLeaderboardRankStore;
  let prisma: PrismaService;
  let moduleRef: Awaited<
    ReturnType<ReturnType<typeof Test.createTestingModule>['compile']>
  >;
  const key = `tournament:test:${randomUUID()}`;

  beforeAll(async () => {
    process.env.RABBITMQ_DISABLED = 'true';
    process.env.REDIS_LEADERBOARD_KEY = key;
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
        MetricsModule,
        PrismaModule,
      ],
      providers: [PostgresLeaderboardRankStore, RedisLeaderboardRankStore],
    }).compile();
    store = moduleRef.get(RedisLeaderboardRankStore);
    prisma = moduleRef.get(PrismaService);
    await moduleRef.init();
  });

  afterAll(async () => {
    const client = new Redis(process.env.REDIS_URL!);
    await client.del(key);
    await client.quit();
    await moduleRef?.close();
    await prisma?.$disconnect();
  });

  beforeEach(async () => {
    await prisma.playerScore.deleteMany();
    const client = new Redis(process.env.REDIS_URL!);
    await client.del(key);
    await client.quit();
  });

  it('applies deltas and ranks with playerId ASC ties', async () => {
    const a = '00000000-0000-4000-8000-000000000001';
    const b = '00000000-0000-4000-8000-000000000002';
    await store.applyDelta(a, 50n);
    await store.applyDelta(b, 50n);
    await store.applyDelta(a, 10n);

    const board = await store.getLeaderboard(b, 10);
    expect(board.top.map((row) => row.playerId)).toEqual([a, b]);
    expect(board.me).toEqual({
      rank: 2,
      playerId: b,
      points: '50',
    });
  });

  it('removes zero/negative scores from the ZSET', async () => {
    const playerId = randomUUID();
    await store.applyDelta(playerId, 20n);
    await store.applyDelta(playerId, -20n);
    expect(await store.cardinality()).toBe(0);
    const board = await store.getLeaderboard(playerId, 10);
    expect(board.me).toBeNull();
  });
});
