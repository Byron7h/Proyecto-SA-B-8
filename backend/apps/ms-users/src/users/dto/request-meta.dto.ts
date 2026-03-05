import { IsOptional, IsString } from 'class-validator';

export class UsersRequestMetaDto {
  @IsOptional()
  @IsString()
  ipAddress?: string;

  @IsOptional()
  @IsString()
  userAgent?: string;
}
