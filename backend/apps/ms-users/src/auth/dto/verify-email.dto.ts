import { Type } from 'class-transformer';
import { IsOptional, IsString, ValidateNested } from 'class-validator';
import { RequestMetaDto } from './request-meta.dto';

export class VerifyEmailDto {
  @IsString()
  token: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RequestMetaDto)
  requestMeta?: RequestMetaDto;
}
