export type AppConfig = {
  port: number;
  databaseUrl: string;
  rabbitmqUrl: string;
  rabbitmqExchange: string;
  rabbitmqQueue: string;
  rabbitmqPrefetch: number;
  /** Map of currency code → USD rate (how many USD for 1 unit of currency). */
  fxToUsd: Record<string, string>;
};

function parseFx(raw: string | undefined): Record<string, string> {
  // Default interview-friendly rates. Override with FX_TO_USD JSON env.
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

export default (): AppConfig => ({
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? '',
  rabbitmqUrl: process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672',
  rabbitmqExchange: process.env.RABBITMQ_EXCHANGE ?? 'bets',
  rabbitmqQueue: process.env.RABBITMQ_QUEUE ?? 'tournament.bets',
  rabbitmqPrefetch: Number(process.env.RABBITMQ_PREFETCH ?? 50),
  fxToUsd: parseFx(process.env.FX_TO_USD),
});
