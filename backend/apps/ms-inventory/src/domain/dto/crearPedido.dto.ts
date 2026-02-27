import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsInt, IsNotEmpty, IsPositive, IsString, MaxLength, ValidateNested} from 'class-validator';
import { CreateDetallePedidoDto } from './crearDetallePedido.dto';

export class CreatePedidoDto {
  @IsInt()
  @IsPositive()
  cliente_id: number;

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

  @IsInt()
  @IsPositive()
  creado_por: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateDetallePedidoDto)
  detalles: CreateDetallePedidoDto[];
}