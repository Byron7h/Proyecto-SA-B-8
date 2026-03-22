import {
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateFormulaDto {
  @IsString()
  @IsNotEmpty()
  nombre: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10)
  sigla: string;

  @IsArray()
  @IsString({ each: true })
  compuestos: string[];

  @IsOptional()
  @IsString()
  estado?: string;
}

export class UpdateFormulaDto {
  @IsOptional()
  @IsString()
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  sigla?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  compuestos?: string[];

  @IsOptional()
  @IsString()
  estado?: string;
}

export class CreateLoteDto {
  @IsString()
  @IsNotEmpty()
  nombreProducto: string;

  @IsDateString()
  fechaCaducidad: string;

  @IsString()
  @IsNotEmpty()
  noOrden: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad: number;

  @IsString()
  @IsNotEmpty()
  tipo: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  formulaId: number;
}

export class UpdateLoteBodyDto {
  @IsOptional()
  @IsString()
  nombreProducto?: string;

  @IsOptional()
  @IsDateString()
  fechaCaducidad?: string;

  @IsOptional()
  @IsString()
  noOrden?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cantidad?: number;

  @IsOptional()
  @IsString()
  tipo?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  formulaId?: number;
}

export class UpdateLoteDto {
  @ValidateNested()
  @Type(() => UpdateLoteBodyDto)
  updateData: UpdateLoteBodyDto;
}

export class FinalizarLoteDto {
  @IsOptional()
  @IsString()
  comentario?: string;
}

export class IniciarOrdenDto {
  @Type(() => Number)
  @IsInt()
  id: number;
}

export class FinalizarOrdenDto {
  @Type(() => Number)
  @IsInt()
  id: number;

  @IsOptional()
  @IsString()
  noLote?: string;

  @IsString()
  @IsNotEmpty()
  comentario: string;
}

export class LogsByModuloDto {
  @IsString()
  @IsNotEmpty()
  modulo: string;
}
