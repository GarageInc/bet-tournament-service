import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import configuration from '../config/configuration';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { LeaderboardService } from './leaderboard.service';

const describeDb = process.env.DATABASE_URL ? describe : describe.skip;

describeDb('LeaderboardService (postgres)', () => {
  let leaderboard: LeaderboardService;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
        PrismaModule,
      ],
      providers: [LeaderboardService],
    }).compile();
    leaderboard = moduleRef.get(LeaderboardService);
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.$disconnect();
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
});
