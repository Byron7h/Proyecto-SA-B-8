import { IsOptional, IsString } from 'class-validator';

export class TicketsRequestMetaDto {
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;
}
