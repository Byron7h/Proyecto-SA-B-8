import {
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

// ──────────────────────────────────────────────
// Trasladar producto al inventario
// ──────────────────────────────────────────────
export class TrasladarInventarioDto {
  @IsNotEmpty({ message: 'El nombre del producto es obligatorio' })
  @IsString()
  nombreProducto: string;

  @IsOptional()
  @IsString()
  tipoProducto?: string;

  @IsNumber({}, { message: 'La cantidad debe ser un número' })
  @Min(1, { message: 'La cantidad debe ser al menos 1' })
  @Type(() => Number)
  cantidad: number;

  @IsOptional()
  @IsString()
  unidad?: string;

  @IsNotEmpty({ message: 'El número de lote es obligatorio' })
  @IsString()
  numeroLote: string;

  @IsNotEmpty({ message: 'La fecha de vencimiento es obligatoria' })
  @IsDateString(
    {},
    { message: 'La fecha de vencimiento debe ser una fecha válida (ISO 8601)' },
  )
  fechaVencimiento: string;
}

// ──────────────────────────────────────────────
// Trasladar lote a inventario con precio
// ──────────────────────────────────────────────
export class TrasladarLoteDto {
  @IsNumber({}, { message: 'El precio base debe ser un número' })
  @Min(0, { message: 'El precio base debe ser mayor o igual a 0' })
  @Type(() => Number)
  precio_base: number;
}

// ──────────────────────────────────────────────
// Detalle de pedido
// ──────────────────────────────────────────────
export class CreateDetallePedidoGatewayDto {
  @IsNumber({}, { message: 'El inventario_id debe ser un número' })
  @Type(() => Number)
  inventario_id: number;

  @IsNumber({}, { message: 'La cantidad debe ser un número' })
  @Min(1, { message: 'La cantidad debe ser al menos 1' })
  @Type(() => Number)
  cantidad: number;

  @IsNumber({}, { message: 'El precio unitario debe ser un número' })
  @Type(() => Number)
  precio_unitario: number;
}

// ──────────────────────────────────────────────
// Crear pedido de distribución
// ──────────────────────────────────────────────
export class CreatePedidoGatewayDto {
  @IsNumber({}, { message: 'El cliente_id debe ser un número' })
  @Type(() => Number)
  cliente_id: number;

  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio' })
  @IsString()
  nombre_cliente: string;

  @IsNotEmpty({ message: 'El NIT del cliente es obligatorio' })
  @IsString()
  nit_cliente: string;

  @IsNotEmpty({ message: 'La dirección de entrega es obligatoria' })
  @IsString()
  direccion_entrega: string;

  @IsArray({ message: 'Los detalles deben ser un arreglo' })
  @ValidateNested({ each: true })
  @Type(() => CreateDetallePedidoGatewayDto)
  detalles: CreateDetallePedidoGatewayDto[];
}

// ──────────────────────────────────────────────
// Query params para logs de inventario
// ──────────────────────────────────────────────
export class InventoryLogsQueryDto {
  @IsOptional()
  @IsNumber({}, { message: 'El usuarioId debe ser un número' })
  @Type(() => Number)
  usuarioId?: number;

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

export class AddCarritoItemGatewayDto {
  @IsNumber({}, { message: 'inventarioId debe ser numérico' })
  @Min(1)
  @Type(() => Number)
  inventarioId: number;

  @IsNumber({}, { message: 'cantidad debe ser numérica' })
  @Min(1)
  @Type(() => Number)
  cantidad: number;
}

export class UpdateCarritoItemGatewayDto {
  @IsNumber({}, { message: 'cantidad debe ser numérica' })
  @Min(1)
  @Type(() => Number)
  cantidad: number;
}

export class CheckoutCarritoGatewayDto {
  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio' })
  @IsString()
  nombre_cliente: string;

  @IsNotEmpty({ message: 'El NIT del cliente es obligatorio' })
  @IsString()
  nit_cliente: string;

  @IsNotEmpty({ message: 'La dirección de entrega es obligatoria' })
  @IsString()
  direccion_entrega: string;

  @IsOptional()
  @IsString()
  comentario?: string;
}
