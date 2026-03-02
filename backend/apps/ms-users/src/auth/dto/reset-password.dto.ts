import { Type } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Matches,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { AuthRequestMetaDto } from './request-meta.dto';

export class AuthResetPasswordDto {
  @IsString()
  token: string;

  @IsString()
  @MinLength(8)
  @Matches(/[A-Z]/, {
    message: 'La contraseña debe tener al menos una mayúscula',
  })
  @Matches(/[a-z]/, {
    message: 'La contraseña debe tener al menos una minúscula',
  })
  @Matches(/[0-9]/, { message: 'La contraseña debe tener al menos un número' })
  @Matches(/[^A-Za-z0-9]/, {
    message: 'La contraseña debe tener al menos un caracter especial',
  })
  newPassword: string;

  @IsString()
  confirmPassword: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => AuthRequestMetaDto)
  requestMeta?: AuthRequestMetaDto;
}
