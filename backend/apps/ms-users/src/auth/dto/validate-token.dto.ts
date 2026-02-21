import { Type } from 'class-transformer';
import { IsOptional, IsString, ValidateNested } from 'class-validator';
import { AuthRequestMetaDto } from './request-meta.dto';

export class AuthValidateTokenDto {
  @IsString()
  token: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => AuthRequestMetaDto)
  requestMeta?: AuthRequestMetaDto;
}
