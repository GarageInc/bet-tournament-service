export type AppConfig = {
  port: number;
  databaseUrl: string;
  rabbitmqUrl: string;
  rabbitmqExchange: string;
  rabbitmqQueue: string;
  rabbitmqPrefetch: number;
  rabbitmqDlqMaxLength: number;
  /** Map of currency code → USD rate (how many USD for 1 unit of currency). */
  fxToUsd: Record<string, string>;
  leaderboardTopN: number;
  dbWriteMaxAttempts: number;
  dbWriteRetryBaseMs: number;
  dbConnectionLimit: number;
  dbStatementTimeoutMs: number;
  dbLockTimeoutMs: number;
  /** When true, /sim HTTP also mirrors events to Rabbit (off by default). */
  simPublishToRabbit: boolean;
  /** Optional Redis URL for O(log N) leaderboard rank projection. */
  redisUrl: string | null;
  redisLeaderboardKey: string;
  redisReconcileIntervalMs: number;
  /** When set, HTTP mutating/read APIs require matching X-Api-Key. */
  apiKey: string | null;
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

/**
 * Ensure Prisma pool + Postgres timeouts are present on DATABASE_URL without
 * duplicating params the operator already set.
 */
export function withDatabasePoolSettings(
  url: string,
  opts: {
    connectionLimit: number;
    statementTimeoutMs: number;
    lockTimeoutMs: number;
  },
): string {
  if (!url) {
    return url;
  }
  const u = new URL(url);
  if (!u.searchParams.has('connection_limit')) {
    u.searchParams.set('connection_limit', String(opts.connectionLimit));
  }
  if (!u.searchParams.has('pool_timeout')) {
    u.searchParams.set('pool_timeout', '10');
  }
  if (!u.searchParams.has('options')) {
    const options = [
      `-c statement_timeout=${opts.statementTimeoutMs}`,
      `-c lock_timeout=${opts.lockTimeoutMs}`,
    ].join(' ');
    u.searchParams.set('options', options);
  }
  return u.toString();
}

export default (): AppConfig => {
  const dbConnectionLimit = positiveInt(process.env.DB_CONNECTION_LIMIT, 8);
  const dbStatementTimeoutMs = positiveInt(
    process.env.DB_STATEMENT_TIMEOUT_MS,
    10_000,
  );
  const dbLockTimeoutMs = positiveInt(process.env.DB_LOCK_TIMEOUT_MS, 3_000);
  const rawDb = process.env.DATABASE_URL ?? '';

  const databaseUrl = withDatabasePoolSettings(rawDb, {
    connectionLimit: dbConnectionLimit,
    statementTimeoutMs: dbStatementTimeoutMs,
    lockTimeoutMs: dbLockTimeoutMs,
  });
  // PrismaClient reads process.env.DATABASE_URL — keep it aligned with pool settings.
  if (databaseUrl) {
    process.env.DATABASE_URL = databaseUrl;
  }

  return {
    port: positiveInt(process.env.PORT, 3000),
    databaseUrl,
    rabbitmqUrl:
      process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672',
    rabbitmqExchange: process.env.RABBITMQ_EXCHANGE ?? 'bets',
    rabbitmqQueue: process.env.RABBITMQ_QUEUE ?? 'tournament.bets',
    rabbitmqPrefetch: positiveInt(process.env.RABBITMQ_PREFETCH, 10),
    rabbitmqDlqMaxLength: positiveInt(process.env.RABBITMQ_DLQ_MAX_LENGTH, 100_000),
    fxToUsd: parseFx(process.env.FX_TO_USD),
    leaderboardTopN: positiveInt(process.env.LEADERBOARD_TOP_N, 100),
    dbWriteMaxAttempts: positiveInt(process.env.DB_WRITE_MAX_ATTEMPTS, 5),
    dbWriteRetryBaseMs: positiveInt(process.env.DB_WRITE_RETRY_BASE_MS, 25),
    dbConnectionLimit,
    dbStatementTimeoutMs,
    dbLockTimeoutMs,
    simPublishToRabbit: process.env.SIM_PUBLISH_TO_RABBIT === 'true',
    redisUrl: process.env.REDIS_URL?.trim() ? process.env.REDIS_URL.trim() : null,
    redisLeaderboardKey:
      process.env.REDIS_LEADERBOARD_KEY?.trim() || 'tournament:leaderboard',
    redisReconcileIntervalMs: positiveInt(
      process.env.REDIS_RECONCILE_INTERVAL_MS,
      60_000,
    ),
    apiKey: process.env.API_KEY?.trim() ? process.env.API_KEY.trim() : null,
  };
};
