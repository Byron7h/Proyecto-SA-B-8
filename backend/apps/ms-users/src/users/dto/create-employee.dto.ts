import { Type } from 'class-transformer';
import {
  IsEmail,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { UsersRequestMetaDto } from './request-meta.dto';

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

  @IsOptional()
  @ValidateNested()
  @Type(() => UsersRequestMetaDto)
  requestMeta?: UsersRequestMetaDto;
}
