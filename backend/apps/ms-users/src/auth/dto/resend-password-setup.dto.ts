import { Type } from 'class-transformer';
import { IsEmail, IsOptional, ValidateNested } from 'class-validator';
import { RequestMetaDto } from './request-meta.dto';

export class ResendPasswordSetupDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => RequestMetaDto)
  requestMeta?: RequestMetaDto;
}
