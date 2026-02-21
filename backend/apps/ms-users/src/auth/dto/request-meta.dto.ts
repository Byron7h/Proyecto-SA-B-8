import { IsOptional, IsString } from 'class-validator';

export class AuthRequestMetaDto {
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;
}
