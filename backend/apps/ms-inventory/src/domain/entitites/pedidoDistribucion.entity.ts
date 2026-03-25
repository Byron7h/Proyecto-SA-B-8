import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { EstadoPedido } from './estadoPedido.entity';
import { DetallePedido } from './detallePedido.entity';

@Entity('pedidos_distribucion')
export class PedidoDistribucion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  numero_pedido: string;

  @Column({ type: 'int' })
  cliente_id: number;

  @Column({ type: 'varchar', length: 200 })
  nombre_cliente: string;

  @Column({ type: 'varchar', length: 20 })
  nit_cliente: string;

  @Column({ type: 'text' })
  direccion_entrega: string;

  @Column({ type: 'varchar', length: 30, default: 'INTERNO' })
  origen: string;

  @Column({ type: 'int', nullable: true })
  carrito_id: number | null;

  @Column({ type: 'int' })
  creado_por: number;

  @CreateDateColumn()
  fecha_creacion: Date;

  @Column({ type: 'timestamp', nullable: true })
  fecha_envio: Date;

  @Column({ type: 'timestamp', nullable: true })
  fecha_entrega: Date;

  @ManyToOne(() => EstadoPedido, (estado) => estado.pedidos)
  @JoinColumn({ name: 'estado_id' })
  estado: EstadoPedido;

  @OneToMany(() => DetallePedido, (detalle) => detalle.pedido)
  detalles: DetallePedido[];
}
