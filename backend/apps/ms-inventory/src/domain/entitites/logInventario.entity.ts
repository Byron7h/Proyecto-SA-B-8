import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn} from 'typeorm';

@Entity('logs_inventario')
export class LogInventario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 20 })
  entidad: string;

  @Column({ type: 'int' })
  entidad_id: number;

  @Column({ type: 'varchar', length: 100 })
  accion: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  estado_anterior: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  estado_nuevo: string | null;

  @Column({ type: 'int' })
  realizado_por: number;

  @Column({ type: 'text', nullable: true })
  comentario: string | null;

  @CreateDateColumn()
  fecha_registro: Date;
}