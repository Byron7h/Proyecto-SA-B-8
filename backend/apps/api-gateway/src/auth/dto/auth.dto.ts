import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

export class AuthLoginDto {
  @IsString()
  username: string;

  @IsString()
  @MinLength(8)
  password: string;
}

export class AuthVerifyEmailDto {
  @IsString()
  token: string;
}

export class AuthResendVerificationDto {
  @IsEmail()
  email: string;
}

export class AuthResendPasswordSetupDto {
  @IsEmail()
  email: string;
}

export class AuthSetInitialPasswordDto {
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
  @Matches(/[0-9]/, {
    message: 'La contraseña debe tener al menos un número',
  })
  @Matches(/[^A-Za-z0-9]/, {
    message: 'La contraseña debe tener al menos un caracter especial',
  })
  newPassword: string;
}

export class AuthValidateTokenDto {
  @IsString()
  token: string;
}

export class AuthForgotPasswordDto {
  @IsEmail()
  email: string;
}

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
  @Matches(/[0-9]/, {
    message: 'La contraseña debe tener al menos un número',
  })
  @Matches(/[^A-Za-z0-9]/, {
    message: 'La contraseña debe tener al menos un caracter especial',
  })
  newPassword: string;

  @IsString()
  confirmPassword: string;
}
