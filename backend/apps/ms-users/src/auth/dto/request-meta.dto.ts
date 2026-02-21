import { IsOptional, IsString } from 'class-validator';

export class RequestMetaDto {
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;
}
