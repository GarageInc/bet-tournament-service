import { HealthService } from './health.service';

describe('HealthService', () => {
  it('reports error when postgres is down', async () => {
    const prisma = {
      playerScore: {
        findFirst: jest.fn(async () => {
          throw new Error('db down');
        }),
      },
    };
    const config = {
      get: (key: string) => {
        if (key === 'rabbitmqUrl') return 'amqp://guest:guest@127.0.0.1:1';
        if (key === 'redisUrl') return null;
        return undefined;
      },
    };
    process.env.RABBITMQ_DISABLED = 'true';

    const svc = new HealthService(prisma as never, config as never);
    const report = await svc.check();

    expect(report.ok).toBe(false);
    expect(report.status).toBe('error');
    expect(report.checks.postgres.status).toBe('down');
    expect(report.checks.rabbitmq.status).toBe('skipped');
    expect(report.checks.redis.status).toBe('skipped');
  });

  it('reports ok when postgres is up and optionals skipped', async () => {
    const prisma = {
      playerScore: {
        findFirst: jest.fn(async () => null),
      },
    };
    const config = {
      get: (key: string) => {
        if (key === 'redisUrl') return null;
        return undefined;
      },
    };
    process.env.RABBITMQ_DISABLED = 'true';

    const svc = new HealthService(prisma as never, config as never);
    const report = await svc.check();

    expect(report.ok).toBe(true);
    expect(report.status).toBe('ok');
    expect(report.checks.postgres.status).toBe('up');
    expect(typeof report.checks.postgres.latencyMs).toBe('number');
  });
});
