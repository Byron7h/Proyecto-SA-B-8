import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { EstadoInventario } from './estadoInventario.entity';
import { DetallePedido } from './detallePedido.entity';

@Entity('inventarios')
export class Inventario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 200 })
  nombre_producto: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  tipo_producto: string;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({ type: 'varchar', length: 20, nullable: true })
  unidad: string;

  @Column({ type: 'varchar', length: 50 })
  numero_lote: string;

  @Column({ type: 'date' })
  fecha_vencimiento: Date;

  @CreateDateColumn()
  fecha_ingreso: Date;

  @Column({ type: 'int' })
  creado_por: number;

  @Column({ type: 'boolean', default: false })
  notificado: boolean;

  @ManyToOne(() => EstadoInventario, (estado) => estado.inventarios)
  @JoinColumn({ name: 'estado_id' })
  estado: EstadoInventario;

  @OneToMany(() => DetallePedido, (detalle) => detalle.inventario)
  detalles: DetallePedido[];
}
