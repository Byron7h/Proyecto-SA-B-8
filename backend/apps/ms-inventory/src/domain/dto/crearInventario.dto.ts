import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, MaxLength, Min} from 'class-validator';

export class CreateInventarioDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nombre_producto: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  tipo_producto?: string;

  @IsInt()
  @Min(0)
  cantidad: number;

  @IsString()
  @IsOptional()
  @MaxLength(20)
  unidad?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  numero_lote: string;

  @IsDateString()
  fecha_vencimiento: string;

  @IsInt()
  @IsPositive()
  estado_id: number;

  @IsInt()
  @IsPositive()
  creado_por: number;

  @IsNotEmpty()
  @IsPositive()
  precio_base: number;
}