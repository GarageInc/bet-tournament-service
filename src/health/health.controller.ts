import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { HealthService } from './health.service';

@Controller()
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /** Liveness: process is up. */
  @Get('health/live')
  live() {
    return { ok: true };
  }

  /** Readiness: dependencies. 503 when Postgres is down. */
  @Get('health')
  async ready(@Res({ passthrough: true }) res: Response) {
    const report = await this.health.check();
    if (!report.ok) {
      res.status(503);
    }
    return report;
  }
}
