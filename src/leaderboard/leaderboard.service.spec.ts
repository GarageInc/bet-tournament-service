import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import configuration from '../config/configuration';
import { MetricsModule } from '../metrics/metrics.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { LeaderboardModule } from './leaderboard.module';
import { LeaderboardService } from './leaderboard.service';

const describeDb = process.env.DATABASE_URL ? describe : describe.skip;

describeDb('LeaderboardService (postgres)', () => {
  let leaderboard: LeaderboardService;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.RABBITMQ_DISABLED = 'true';
    delete process.env.REDIS_URL;
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
        MetricsModule,
        PrismaModule,
        LeaderboardModule,
      ],
    }).compile();
    leaderboard = moduleRef.get(LeaderboardService);
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  beforeEach(async () => {
    await prisma.playerScore.deleteMany();
  });

  it('ranks ties by playerId ascending', async () => {
    const a = '00000000-0000-4000-8000-000000000001';
    const b = '00000000-0000-4000-8000-000000000002';
    const c = '00000000-0000-4000-8000-000000000003';
    await prisma.playerScore.createMany({
      data: [
        { playerId: a, points: 50n },
        { playerId: b, points: 50n },
        { playerId: c, points: 10n },
      ],
    });

    const forB = await leaderboard.getLeaderboard(b);
    expect(forB.me).toEqual({
      rank: 2,
      playerId: b,
      points: '50',
    });
    expect(forB.top.map((row) => row.playerId)).toEqual([a, b, c]);
  });

  it('returns null me for unknown player but still returns top', async () => {
    const playerId = randomUUID();
    await prisma.playerScore.create({
      data: { playerId, points: 7n },
    });
    const board = await leaderboard.getLeaderboard(randomUUID());
    expect(board.me).toBeNull();
    expect(board.top).toHaveLength(1);
  });

  it('ranks a dense board without dropping tail players', async () => {
    const rows = Array.from({ length: 250 }, (_, i) => {
      const n = String(i + 1).padStart(12, '0');
      return {
        playerId: `00000000-0000-4000-8000-${n}`,
        points: BigInt(250 - i),
      };
    });
    await prisma.playerScore.createMany({ data: rows });
    const last = rows[rows.length - 1]!;
    const board = await leaderboard.getLeaderboard(last.playerId);
    expect(board.me?.rank).toBe(250);
    expect(board.top).toHaveLength(100);
    expect(board.top[0]?.points).toBe('250');
  });
});
