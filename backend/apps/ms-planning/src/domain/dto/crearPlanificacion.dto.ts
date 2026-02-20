import { IsNotEmpty, IsNumber } from 'class-validator';

export class CreatePlanificacionDto {

  @IsNotEmpty()
  descripcion: string;

  @IsNotEmpty()
  producto: string;

  @IsNumber()
  cantidad: number;
}