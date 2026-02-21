import { IsEmail, IsIn, IsOptional, IsString, Matches } from 'class-validator';

export class CreateEmployeeDto {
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

  @IsString()
  role: string;

  @IsOptional()
  @IsIn(['ADMIN'])
  requestedByRole?: 'ADMIN';
}
