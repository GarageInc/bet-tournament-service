import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import amqp from 'amqplib';
import { randomUUID } from 'crypto';
import configuration from '../config/configuration';
import { LeaderboardModule } from '../leaderboard/leaderboard.module';
import { MetricsModule } from '../metrics/metrics.module';
import { PrismaModule } from '../prisma/prisma.module';
import { PrismaService } from '../prisma/prisma.service';
import { ROUTING_SETTLED } from '../scoring/events';
import { ScoringModule } from '../scoring/scoring.module';
import { settleMessageId } from './message-id';
import { RabbitMqConsumer } from './rabbitmq.consumer';

const describeBroker =
  process.env.DATABASE_URL && process.env.RABBITMQ_URL ? describe : describe.skip;

describeBroker('RabbitMqConsumer (broker)', () => {
  let prisma: PrismaService;
  let moduleRef: Awaited<ReturnType<ReturnType<typeof Test.createTestingModule>['compile']>>;

  beforeAll(async () => {
    process.env.RABBITMQ_DISABLED = 'false';
    moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
        MetricsModule,
        PrismaModule,
        LeaderboardModule,
        ScoringModule,
      ],
      providers: [RabbitMqConsumer],
    }).compile();

    prisma = moduleRef.get(PrismaService);
    await moduleRef.init();
  }, 60_000);

  afterAll(async () => {
    await moduleRef?.close();
    await prisma?.$disconnect();
  });

  beforeEach(async () => {
    await prisma.processedMessage.deleteMany();
    await prisma.betLedger.deleteMany();
    await prisma.playerScore.deleteMany();
  });

  it('consumes settle and awards points once', async () => {
    const betId = randomUUID();
    const playerId = randomUUID();
    const exchange = process.env.RABBITMQ_EXCHANGE ?? 'bets';
    const url = process.env.RABBITMQ_URL!;
    const conn = await amqp.connect(url);
    const ch = await conn.createChannel();
    await ch.assertExchange(exchange, 'topic', { durable: true });
    ch.publish(
      exchange,
      ROUTING_SETTLED,
      Buffer.from(
        JSON.stringify({
          betId,
          playerId,
          currency: 'USD',
          stake: '10',
          winAmount: '33',
          settledAt: new Date().toISOString(),
        }),
      ),
      {
        contentType: 'application/json',
        deliveryMode: 2,
        messageId: settleMessageId(betId),
      },
    );
    await ch.close();
    await conn.close();

    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      const score = await prisma.playerScore.findUnique({ where: { playerId } });
      if (score?.points === 33n) {
        break;
      }
      await new Promise((r) => setTimeout(r, 200));
    }

    const score = await prisma.playerScore.findUniqueOrThrow({
      where: { playerId },
    });
    expect(score.points).toBe(33n);
    expect(
      await prisma.processedMessage.findUnique({
        where: { messageId: settleMessageId(betId) },
      }),
    ).toBeTruthy();
  }, 30_000);
});
