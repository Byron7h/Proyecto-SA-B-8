import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Inventario } from './inventario.entity';
import { DescuentoVolumen } from './descuentoVolumen.entity';

@Entity('tipos_producto')
export class TipoProducto {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 30, unique: true })
  codigo: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  nombre: string;

  @Column({ type: 'varchar', length: 20 })
  icono: string;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @OneToMany(() => Inventario, (inventario) => inventario.tipo_producto_ref)
  inventarios: Inventario[];

  @OneToMany(() => DescuentoVolumen, (descuento) => descuento.tipo_producto)
  descuentos: DescuentoVolumen[];
}
