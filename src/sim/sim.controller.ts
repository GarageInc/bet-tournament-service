import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiKeyGuard } from '../auth/api-key.guard';
import { SimDemoDto, SimRollbackDto, SimSettleDto } from './sim.dto';
import { SimService } from './sim.service';

@Controller('sim')
@UseGuards(ApiKeyGuard)
export class SimController {
  constructor(private readonly sim: SimService) {}

  @Post('settle')
  settle(@Body() dto: SimSettleDto) {
    return this.sim.settle(dto);
  }

  @Post('rollback')
  rollback(@Body() dto: SimRollbackDto) {
    return this.sim.rollback(dto);
  }

  @Post('demo')
  demo(@Body() dto: SimDemoDto) {
    return this.sim.demo(dto);
  }
}
