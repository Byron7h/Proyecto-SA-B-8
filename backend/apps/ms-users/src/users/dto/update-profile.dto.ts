import { IsEmail, IsInt, IsOptional, IsString, Matches } from 'class-validator';

export class UsersUpdateProfileDto {
  @IsInt()
  userId: number;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @Matches(/^\d{8}$/, { message: 'El teléfono debe tener 8 dígitos' })
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  nit?: string;

  @IsOptional()
  @IsString()
  username?: string;
}