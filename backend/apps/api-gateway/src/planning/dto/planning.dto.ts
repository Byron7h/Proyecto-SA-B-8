import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

// ──────────────────────────────────────────────
// Crear orden de planificación
// ──────────────────────────────────────────────
export class CreatePlanningOrderDto {
  @IsNotEmpty({ message: 'La descripción es obligatoria' })
  @IsString()
  descripcion: string;

  @IsNotEmpty({ message: 'El producto es obligatorio' })
  @IsString()
  producto: string;

  @IsNumber({}, { message: 'La cantidad debe ser un número' })
  @Min(1, { message: 'La cantidad debe ser al menos 1' })
  @Type(() => Number)
  cantidad: number;

  @IsNotEmpty({ message: 'La fecha de vencimiento es obligatoria' })
  @IsDateString(
    {},
    { message: 'La fecha de vencimiento debe ser una fecha válida (ISO 8601)' },
  )
  fecha_vencimiento: string;
}

// ──────────────────────────────────────────────
// Guardar modificación de orden
// ──────────────────────────────────────────────
export class UpdatePlanningOrderDto {
  @IsOptional()
  @IsString()
  descripcion?: string;

  @IsOptional()
  @IsString()
  producto?: string;

  @IsOptional()
  @IsNumber({}, { message: 'La cantidad debe ser un número' })
  @Min(1, { message: 'La cantidad debe ser al menos 1' })
  @Type(() => Number)
  cantidad?: number;

  @IsOptional()
  @IsDateString(
    {},
    { message: 'La fecha de vencimiento debe ser una fecha válida (ISO 8601)' },
  )
  fecha_vencimiento?: string;
}

// ──────────────────────────────────────────────
// Query params para logs de planificación
// ──────────────────────────────────────────────
export class PlanningLogsQueryDto {
  @IsOptional()
  @IsNumber({}, { message: 'El usuario debe ser un número' })
  @Type(() => Number)
  usuario?: number;

  @IsOptional()
  @IsDateString({}, { message: 'fechaInicio debe ser una fecha válida' })
  fechaInicio?: string;

  @IsOptional()
  @IsDateString({}, { message: 'fechaFin debe ser una fecha válida' })
  fechaFin?: string;

  @IsOptional()
  @IsString()
  accion?: string;
}
