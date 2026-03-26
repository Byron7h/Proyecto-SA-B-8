import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CarritoEcommerce } from './carritoEcommerce.entity';
import { Inventario } from './inventario.entity';

@Entity('carrito_items')
export class CarritoItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  cantidad: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  precio_unitario: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  descuento_porcentaje: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creado_en: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  actualizado_en: Date;

  @ManyToOne(() => CarritoEcommerce, (carrito) => carrito.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'carrito_id' })
  carrito: CarritoEcommerce;

  @ManyToOne(() => Inventario, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'inventario_id' })
  inventario: Inventario;
}
