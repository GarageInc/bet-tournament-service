import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import configuration from '../config/configuration';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';
import { MetricsModule } from '../metrics/metrics.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import {
  ROUTING_ROLLBACK,
  ROUTING_SETTLED,
} from './events';
import { ScoringService } from './scoring.service';

const describeDb = process.env.DATABASE_URL ? describe : describe.skip;

describeDb('ScoringService (postgres)', () => {
  let scoring: ScoringService;
  let prisma: PrismaService;

  beforeAll(async () => {
    process.env.RABBITMQ_DISABLED = 'true';
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
        MetricsModule,
        PrismaModule,
        LeaderboardModule,
      ],
      providers: [ScoringService],
    }).compile();

    scoring = moduleRef.get(ScoringService);
    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  beforeEach(async () => {
    await prisma.processedMessage.deleteMany();
    await prisma.betLedger.deleteMany();
    await prisma.playerScore.deleteMany();
  });

  it('sums parallel settles for the same player', async () => {
    const playerId = randomUUID();
    const bets = Array.from({ length: 8 }, () => randomUUID());

    const results = await Promise.all(
      bets.map((betId, i) =>
        scoring.applySettled({
          betId,
          playerId,
          currency: 'USD',
          stake: '1',
          winAmount: String(10 + i),
          settledAt: new Date().toISOString(),
        }),
      ),
    );

    expect(results.every((r) => r.outcome === 'applied')).toBe(true);
    const expected = bets.reduce((sum, _, i) => sum + 10n + BigInt(i), 0n);
    const score = await prisma.playerScore.findUniqueOrThrow({
      where: { playerId },
    });
    expect(score.points).toBe(expected);
    expect(await prisma.betLedger.count()).toBe(bets.length);
  });

  it('settle then rollback nets zero and is idempotent', async () => {
    const betId = randomUUID();
    const playerId = randomUUID();
    await scoring.applySettled({
      betId,
      playerId,
      currency: 'USD',
      stake: '10',
      winAmount: '40',
      settledAt: new Date().toISOString(),
    });
    await scoring.applyRollback({ betId, playerId });
    await scoring.applyRollback({ betId, playerId });

    const score = await prisma.playerScore.findUniqueOrThrow({
      where: { playerId },
    });
    expect(score.points).toBe(0n);
    const ledger = await prisma.betLedger.findUniqueOrThrow({
      where: { betId },
    });
    expect(ledger.status).toBe('ROLLED_BACK');
  });

  it('marks message id once for duplicate deliveries', async () => {
    const betId = randomUUID();
    const playerId = randomUUID();
    const messageId = `settle:${betId}`;
    const event = {
      betId,
      playerId,
      currency: 'USD' as const,
      stake: '10',
      winAmount: '15',
      settledAt: new Date().toISOString(),
    };

    const first = await scoring.applySettled(event, {
      messageId,
      routingKey: ROUTING_SETTLED,
    });
    const second = await scoring.applySettled(event, {
      messageId,
      routingKey: ROUTING_SETTLED,
    });

    expect(first.outcome).toBe('applied');
    expect(second.outcome).toBe('duplicate');
    expect(await prisma.processedMessage.count()).toBe(1);
    const score = await prisma.playerScore.findUniqueOrThrow({
      where: { playerId },
    });
    expect(score.points).toBe(15n);
  });

  it('rollback-before-settle placeholder blocks later award', async () => {
    const betId = randomUUID();
    const playerId = randomUUID();
    await scoring.applyRollback(
      { betId, playerId },
      { messageId: `rollback:${betId}`, routingKey: ROUTING_ROLLBACK },
    );
    const settle = await scoring.applySettled({
      betId,
      playerId,
      currency: 'USD',
      stake: '10',
      winAmount: '99',
      settledAt: new Date().toISOString(),
    });
    expect(settle.outcome).toBe('ignored');
    expect(await prisma.playerScore.count()).toBe(0);
  });
});
