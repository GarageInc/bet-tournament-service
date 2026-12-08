import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'crypto';
import configuration from '../config/configuration';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';
import { MetricsModule } from '../metrics/metrics.module';
import { MetricsService } from '../metrics/metrics.service';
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
  let metrics: MetricsService;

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
    metrics = moduleRef.get(MetricsService);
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

  it('does not mark processed for incomplete rollback without playerId', async () => {
    const betId = randomUUID();
    const result = await scoring.applyRollback(
      { betId },
      { messageId: `rollback:${betId}`, routingKey: ROUTING_ROLLBACK },
    );
    expect(result).toEqual({
      outcome: 'ignored',
      reason: 'rollback before settle without playerId',
    });
    expect(await prisma.processedMessage.count()).toBe(0);
    expect(await prisma.betLedger.count()).toBe(0);
  });

  it('handles concurrent settle and rollback on the same betId', async () => {
    const betId = randomUUID();
    const playerId = randomUUID();
    const settledAt = new Date().toISOString();

    const [settle, rollback] = await Promise.all([
      scoring.applySettled({
        betId,
        playerId,
        currency: 'USD',
        stake: '10',
        winAmount: '50',
        settledAt,
      }),
      scoring.applyRollback({ betId, playerId }),
    ]);

    expect(['applied', 'ignored', 'duplicate']).toContain(settle.outcome);
    expect(['applied', 'duplicate', 'ignored']).toContain(rollback.outcome);

    const ledger = await prisma.betLedger.findUnique({ where: { betId } });
    expect(ledger).toBeTruthy();
    const score = await prisma.playerScore.findUnique({ where: { playerId } });
    if (ledger?.status === 'ROLLED_BACK') {
      expect(score?.points ?? 0n).toBe(0n);
    } else {
      expect(ledger?.status).toBe('SETTLED');
      expect(score?.points).toBe(50n);
    }
  });

  it('skips player_scores row for zero-point settles', async () => {
    const betId = randomUUID();
    const playerId = randomUUID();
    const result = await scoring.applySettled({
      betId,
      playerId,
      currency: 'USD',
      stake: '10',
      winAmount: '0.4',
      settledAt: new Date().toISOString(),
    });
    expect(result.outcome).toBe('applied');
    expect(result).toMatchObject({ pointsDelta: 0n });
    expect(await prisma.playerScore.count()).toBe(0);
    expect(await prisma.betLedger.count()).toBe(1);
  });

  it('records settle/rollback metrics', async () => {
    const before = metrics.snapshot().counters;
    const betId = randomUUID();
    const playerId = randomUUID();
    await scoring.applySettled({
      betId,
      playerId,
      currency: 'EUR',
      stake: '10',
      winAmount: '10',
      settledAt: new Date().toISOString(),
    });
    await scoring.applyRollback({ betId, playerId });
    await scoring.applyRollback({ betId, playerId });

    const after = metrics.snapshot().counters;
    expect(after.settleApplied - before.settleApplied).toBeGreaterThanOrEqual(1);
    expect(after.rollbackApplied - before.rollbackApplied).toBeGreaterThanOrEqual(1);
    expect(
      after.rollbackDuplicate - before.rollbackDuplicate,
    ).toBeGreaterThanOrEqual(1);
  });

  it('keeps marker and ledger atomic for a settled message', async () => {
    const betId = randomUUID();
    const playerId = randomUUID();
    const messageId = `settle:${betId}`;
    await scoring.applySettled(
      {
        betId,
        playerId,
        currency: 'USD',
        stake: '10',
        winAmount: '12',
        settledAt: new Date().toISOString(),
      },
      { messageId, routingKey: ROUTING_SETTLED },
    );

    const [ledger, marker, score] = await Promise.all([
      prisma.betLedger.findUnique({ where: { betId } }),
      prisma.processedMessage.findUnique({ where: { messageId } }),
      prisma.playerScore.findUnique({ where: { playerId } }),
    ]);
    expect(ledger?.status).toBe('SETTLED');
    expect(marker?.routingKey).toBe(ROUTING_SETTLED);
    expect(score?.points).toBe(12n);
  });
});
