import {
  IsDateString,
  IsEmail,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Matches,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UsersCreateEmployeeDto {
  @IsString()
  firstName: string;

  @IsString()
  lastName: string;

  @IsString()
  dpi: string;

  @IsEmail()
  email: string;

  @IsString()
  @Matches(/^\d{8}$/, { message: 'El teléfono debe tener 8 dígitos' })
  phone: string;

  @IsString()
  address: string;

  @IsInt()
  roleId: number;
}

export class UsersCreateClientDto {
  @IsString()
  companyOrPersonName: string;

  @IsString()
  nit: string;

  @IsString()
  address: string;

  @IsEmail()
  email: string;

  @IsString()
  username: string;

  @IsString()
  @Matches(/^\d{8}$/, { message: 'El teléfono debe tener 8 dígitos' })
  phone: string;
}

export class UsersGetProfileDto {
  @IsInt()
  userId: number;
}

export class UsersUpdateProfileDto {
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

export class UsersDeactivateUserDto {
  @IsInt()
  userId: number;

  @IsString()
  @MinLength(3)
  reason: string;
}

export class UsersReactivateUserDto {
  @IsInt()
  userId: number;
}

export class UsersListUsersDto {
  @IsOptional()
  @IsString()
  estado?: string;

  @IsOptional()
  @IsString()
  rol?: string;

  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  correo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Max(100)
  limit?: number;
}

export class UsersListOptionsDto {
  @IsOptional()
  @IsString()
  rol?: string;

  @IsOptional()
  @IsString()
  estado?: string;
}

export class UsersDeactivateUserRequestDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  reason: string;
}

export class LogsListLogsDto {
  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsString()
  domain?: string;

  @IsOptional()
  @IsDateString()
  fechaInicio?: string;

  @IsOptional()
  @IsDateString()
  fechaFin?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  userId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Max(100)
  limit?: number;
}
