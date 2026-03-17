import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Inventario } from './inventario.entity';

@Entity('estados_inventario')
export class EstadoInventario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  estado: string;

  @OneToMany(() => Inventario, (inventario) => inventario.estado)
  inventarios: Inventario[];
}
