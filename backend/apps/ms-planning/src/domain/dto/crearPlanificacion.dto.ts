import { IsNotEmpty, IsNumber, IsDateString } from 'class-validator';

export class CreatePlanificacionDto {

  @IsNotEmpty()
  descripcion: string;

  @IsNotEmpty()
  producto: string;

  @IsNumber()
  cantidad: number;

  @IsNotEmpty()
  @IsDateString()
  fecha_vencimiento: string;
}