import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { PedidoDistribucion } from './pedidoDistribucion.entity';

@Entity('estados_pedido')
export class EstadoPedido {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  estado: string;

  @OneToMany(() => PedidoDistribucion, (pedido) => pedido.estado)
  pedidos: PedidoDistribucion[];
}
