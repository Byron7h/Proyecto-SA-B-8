// src/domain/entities/log-planificacion.entity.ts

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Planificacion } from './planificacion.entity';
import { Estado } from './estado.entity';

@Entity('logs_planificacion')
export class LogPlanificacion {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Planificacion)
  @JoinColumn({ name: 'orden_id' })
  orden: Planificacion;

  @Column({
    type: 'varchar',
    length: 100,
    nullable: false,
  })
  accion: string;

  @ManyToOne(() => Estado, { nullable: true })
  @JoinColumn({ name: 'estado_anterior_id' })
  estado_anterior: Estado | null;

  @ManyToOne(() => Estado, { nullable: true })
  @JoinColumn({ name: 'estado_nuevo_id' })
  estado_nuevo: Estado;

  @Column({
    type: 'int',
    nullable: false,
  })
  realizado_por: number;

  @Column({
    type: 'text',
    nullable: true,
  })
  comentario: string;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  fecha_registro: Date;
}
