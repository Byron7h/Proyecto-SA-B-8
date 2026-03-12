/**
 * DTOs de Lotes
 *
 * Validan los datos que llegan al microservicio vía NATS.
 */

import {
  IsString,
  IsNotEmpty,
  IsInt,
  IsPositive,
  IsOptional,
  IsDateString,
  Min,
} from 'class-validator';

export class CreateLoteDto {
  @IsString()
  @IsNotEmpty()
  nombreProducto: string;

  /**
   * fechaCaducidad debe venir en formato ISO: "2026-12-31"
   * @IsDateString() valida que sea una fecha válida
   */
  @IsDateString()
  fechaCaducidad: string;

  @IsOptional()
  @IsString()
  noOrden?: string;

  @IsInt()
  @IsPositive()
  cantidad: number;

  @IsString()
  @IsNotEmpty()
  tipo: string;

  @IsInt()
  @IsPositive()
  formulaId: number; // ID de la fórmula a usar (debe estar Activa)
}

export class UpdateLoteDto {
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
  @IsInt()
  @IsPositive()
  cantidad?: number;

  @IsOptional()
  @IsString()
  tipo?: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  formulaId?: number;
}

export class FinalizarLoteDto {
  // El supervisor puede agregar un comentario al finalizar
  @IsOptional()
  @IsString()
  comentario?: string;

  // unidad requerida por inventario: unidad, caja, blister, etc.
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  unidad?: string;
}
