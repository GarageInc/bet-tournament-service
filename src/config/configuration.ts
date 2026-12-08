export type AppConfig = {
  port: number;
  databaseUrl: string;
  rabbitmqUrl: string;
  rabbitmqExchange: string;
  rabbitmqQueue: string;
  rabbitmqPrefetch: number;
  /** Map of currency code → USD rate (how many USD for 1 unit of currency). */
  fxToUsd: Record<string, string>;
  leaderboardTopN: number;
  dbWriteMaxAttempts: number;
  dbWriteRetryBaseMs: number;
  /** When true, /sim HTTP also mirrors events to Rabbit (off by default). */
  simPublishToRabbit: boolean;
};

function parseFx(raw: string | undefined): Record<string, string> {
  const defaults: Record<string, string> = {
    USD: '1',
    EUR: '1.08',
    GBP: '1.27',
    RUB: '0.011',
  };
  if (!raw || raw.trim() === '') {
    return defaults;
  }
  const parsed = JSON.parse(raw) as Record<string, string | number>;
  const out: Record<string, string> = { ...defaults };
  for (const [k, v] of Object.entries(parsed)) {
    out[k.toUpperCase()] = String(v);
  }
  return out;
}

function positiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw ?? fallback);
  if (!Number.isFinite(n) || n <= 0) {
    return fallback;
  }
  return Math.floor(n);
}

export default (): AppConfig => ({
  port: positiveInt(process.env.PORT, 3000),
  databaseUrl: process.env.DATABASE_URL ?? '',
  rabbitmqUrl: process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672',
  rabbitmqExchange: process.env.RABBITMQ_EXCHANGE ?? 'bets',
  rabbitmqQueue: process.env.RABBITMQ_QUEUE ?? 'tournament.bets',
  // Keep well under a typical Prisma pool so serializable waits cannot starve reads.
  rabbitmqPrefetch: positiveInt(process.env.RABBITMQ_PREFETCH, 10),
  fxToUsd: parseFx(process.env.FX_TO_USD),
  leaderboardTopN: positiveInt(process.env.LEADERBOARD_TOP_N, 100),
  dbWriteMaxAttempts: positiveInt(process.env.DB_WRITE_MAX_ATTEMPTS, 5),
  dbWriteRetryBaseMs: positiveInt(process.env.DB_WRITE_RETRY_BASE_MS, 25),
  simPublishToRabbit: process.env.SIM_PUBLISH_TO_RABBIT === 'true',
});
