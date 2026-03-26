import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { CarritoItem } from './carritoItem.entity';

@Entity('carritos_ecommerce')
export class CarritoEcommerce {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'int' })
  cliente_id: number;

  @Column({ type: 'varchar', length: 20, default: 'ABIERTO' })
  estado: string;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  creado_en: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  actualizado_en: Date;

  @OneToMany(() => CarritoItem, (item) => item.carrito)
  items: CarritoItem[];
}
