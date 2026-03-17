/**
 * DTOs (Data Transfer Objects) de Fórmulas
 *
 * Los DTOs definen la "forma" de los datos que se esperan recibir.
 * class-validator revisa automáticamente que los datos cumplan las reglas.
 *
 * Si alguien manda datos incorrectos, NestJS responde con error 400 automáticamente.
 */

import {
  IsString,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsIn,
  MaxLength,
  MinLength,
} from 'class-validator';

// DTO para CREAR una fórmula
export class CreateFormulaDto {
  @IsString()
  @IsNotEmpty({ message: 'El nombre no puede estar vacío' })
  @MaxLength(100)
  nombre: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  @MinLength(2)
  sigla: string; // Ejemplo: "AFC", "PMX"

  @IsArray()
  @IsString({ each: true }) // cada elemento del array debe ser string
  compuestos: string[];

  // @IsOptional() significa que si no viene este campo, no falla
  @IsOptional()
  @IsIn(['Activa', 'Inactiva'])
  estado?: string;
}

// DTO para MODIFICAR una fórmula (todos los campos son opcionales)
export class UpdateFormulaDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  sigla?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  compuestos?: string[];

  @IsOptional()
  @IsIn(['Activa', 'Inactiva'])
  estado?: string;
}
