import { IsIn, IsNumberString, IsOptional, IsUUID, IsString, MinLength, MaxLength } from 'class-validator';

export class SimSettleDto {
  @IsOptional()
  @IsUUID()
  betId?: string;

  @IsUUID()
  playerId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(16)
  currency!: string;

  @IsNumberString()
  stake!: string;

  @IsNumberString()
  winAmount!: string;
}

export class SimRollbackDto {
  @IsUUID()
  betId!: string;

  @IsOptional()
  @IsUUID()
  playerId?: string;
}

export class SimDemoDto {
  @IsOptional()
  @IsIn(['quick', 'full'])
  mode?: 'quick' | 'full';
}
