import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AuthRequestMetaDto } from './request-meta.dto';

export class AuthLoginDto {
  @IsString()
  username: string;

  @IsString()
  @MinLength(8)
  password: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => AuthRequestMetaDto)
  requestMeta?: AuthRequestMetaDto;
}
