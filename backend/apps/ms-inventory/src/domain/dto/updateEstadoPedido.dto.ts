import { IsInt, IsPositive } from 'class-validator';

export class UpdateEstadoPedidoDto {
  @IsInt()
  @IsPositive()
  estado_id: number;
}
