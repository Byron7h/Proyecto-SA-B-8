// src/domain/entities/planificacion.entity.ts

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Estado } from './estado.entity';

@Entity('Planificaciones')
export class Planificacion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'varchar',
    length: 50,
    unique: true,
    nullable: false,
  })
  numero_orden: string;

  @Column({
    type: 'text',
    nullable: true,
  })
  descripcion: string;

  @Column({
    type: 'varchar',
    length: 200,
    nullable: false,
  })
  producto: string;

  @Column({
    type: 'int',
    nullable: false,
  })
  cantidad: number;

  // FK Estado
  @ManyToOne(() => Estado, (estado) => estado.planificaciones, { eager: true })
  @JoinColumn({ name: 'estado_id' })
  estado: Estado;

  @Column({
    type: 'int',
    nullable: false,
  })
  creado_por: number;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_creacion: Date;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  fecha_aprobacion: Date;

  @Column({
    type: 'timestamp',
    nullable: true,
  })
  fecha_vencimiento: Date;
}
