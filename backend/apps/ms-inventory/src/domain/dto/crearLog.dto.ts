import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateLogDto {
  @IsString()
  @IsIn(['INVENTARIO', 'PEDIDO'])
  entidad: string;

  @IsInt()
  @IsPositive()
  entidad_id: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  accion: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  estado_anterior?: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  estado_nuevo?: string;

  @IsInt()
  @IsPositive()
  realizado_por: number;

  @IsString()
  @IsOptional()
  comentario?: string;
}
