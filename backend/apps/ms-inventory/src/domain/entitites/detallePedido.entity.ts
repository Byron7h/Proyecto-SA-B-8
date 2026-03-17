import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Inventario } from './inventario.entity';
import { PedidoDistribucion } from './pedidoDistribucion.entity';

@Entity('detalle_pedido')
export class DetallePedido {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  precio_unitario: number;

  // subtotal es columna generada en DB, solo la leemos
  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    insert: false,
    update: false,
    nullable: true,
  })
  subtotal: number;

  @ManyToOne(() => PedidoDistribucion, (pedido) => pedido.detalles)
  @JoinColumn({ name: 'pedido_id' })
  pedido: PedidoDistribucion;

  @ManyToOne(() => Inventario, (inventario) => inventario.detalles)
  @JoinColumn({ name: 'inventario_id' })
  inventario: Inventario;
}
