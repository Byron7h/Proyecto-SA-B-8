import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TipoProducto } from './tipoProducto.entity';

@Entity('descuentos_volumen')
export class DescuentoVolumen {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  cantidad_minima: number;

  @Column({ type: 'int', nullable: true })
  cantidad_maxima: number | null;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  porcentaje_descuento: number;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @ManyToOne(() => TipoProducto, (tipo) => tipo.descuentos, { nullable: true })
  @JoinColumn({ name: 'tipo_producto_id' })
  tipo_producto: TipoProducto | null;
}
