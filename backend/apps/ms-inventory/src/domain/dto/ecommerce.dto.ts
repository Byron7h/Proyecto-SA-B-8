import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class AddCarritoItemDto {
  @IsInt()
  @IsPositive()
  inventarioId: number;

  @IsInt()
  @Min(1)
  cantidad: number;
}

export class UpdateCarritoItemDto {
  @IsInt()
  @Min(1)
  cantidad: number;
}

export class CheckoutCarritoDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  nombre_cliente: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  nit_cliente: string;

  @IsString()
  @IsNotEmpty()
  direccion_entrega: string;

  @IsOptional()
  @IsString()
  comentario?: string;
}
