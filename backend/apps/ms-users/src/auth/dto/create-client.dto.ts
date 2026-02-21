import { Type } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { RequestMetaDto } from './request-meta.dto';

export class CreateClientDto {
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

  @IsOptional()
  @ValidateNested()
  @Type(() => RequestMetaDto)
  requestMeta?: RequestMetaDto;
}