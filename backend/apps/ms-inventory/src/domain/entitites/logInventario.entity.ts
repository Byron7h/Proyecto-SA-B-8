import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Inventario } from './inventario.entity';
import { PedidoDistribucion } from './pedidoDistribucion.entity';
import { EstadoInventario } from './estadoInventario.entity';

@Entity('logs_inventario')
export class LogInventario {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Inventario, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'inventario_id' })
  inventario: Inventario | null;

  @ManyToOne(() => PedidoDistribucion, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'pedido_id' })
  pedido: PedidoDistribucion | null;

  @Column({ type: 'varchar', length: 100 })
  accion: string;

  @ManyToOne(() => EstadoInventario, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'estado_anterior_id' })
  estado_anterior: EstadoInventario | null;

  @ManyToOne(() => EstadoInventario, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'estado_nuevo_id' })
  estado_nuevo: EstadoInventario | null;

  @Column({ type: 'int' })
  realizado_por: number;

  @Column({ type: 'text', nullable: true })
  comentario: string | null;

  @CreateDateColumn()
  fecha_registro: Date;
}
