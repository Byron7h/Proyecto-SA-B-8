// src/domain/entities/estado.entity.ts

import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Planificacion } from './planificacion.entity';
import { LogPlanificacion } from './log_planificacion.entity';

@Entity('Estados')
export class Estado {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'varchar',
    length: 50,
    unique: true,
    nullable: false,
  })
  estado: string;

  // Relación inversa con Planificaciones
  @OneToMany(() => Planificacion, (planificacion) => planificacion.estado)
  planificaciones: Planificacion[];

  @OneToMany(() => LogPlanificacion, (log) => log.estado_anterior)
  logsEstadoAnterior: LogPlanificacion[];

  @OneToMany(() => LogPlanificacion, (log) => log.estado_nuevo)
  logsEstadoNuevo: LogPlanificacion[];
}
