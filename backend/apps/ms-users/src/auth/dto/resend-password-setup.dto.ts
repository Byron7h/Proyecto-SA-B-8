import { Type } from 'class-transformer';
import { IsEmail, IsOptional, ValidateNested } from 'class-validator';
import { AuthRequestMetaDto } from './request-meta.dto';

export class AuthResendPasswordSetupDto {
  @IsEmail()
  email: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => AuthRequestMetaDto)
  requestMeta?: AuthRequestMetaDto;
}
