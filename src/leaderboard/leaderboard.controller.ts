import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  UseGuards,
} from '@nestjs/common';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { LeaderboardService } from './leaderboard.service';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Controller()
export class LeaderboardController {
  constructor(private readonly leaderboard: LeaderboardService) {}

  @Get('leaderboard')
  @UseGuards(ApiKeyGuard)
  async getLeaderboard(@Headers('x-player-id') playerId: string | undefined) {
    if (!playerId) {
      throw new BadRequestException('X-Player-Id header is required');
    }
    if (!UUID_RE.test(playerId)) {
      throw new BadRequestException('X-Player-Id must be a UUID');
    }
    return this.leaderboard.getLeaderboard(playerId);
  }

  @Get('health')
  health() {
    return { ok: true };
  }
}
