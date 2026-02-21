import { IsString, Matches, MinLength } from 'class-validator';

export class SetInitialPasswordDto {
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
}
