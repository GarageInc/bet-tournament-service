import { Body, Controller, Post } from '@nestjs/common';
import { SimDemoDto, SimRollbackDto, SimSettleDto } from './sim.dto';
import { SimService } from './sim.service';

@Controller('sim')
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
