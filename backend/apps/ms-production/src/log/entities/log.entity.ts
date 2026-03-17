/**
 * LOG ENTITY
 *
 * Registra cada acción importante que ocurre en el microservicio.
 * Los administradores pueden ver estos logs para detectar anomalías.
 *
 * Se guarda: quién hizo qué, cuándo y en qué módulo.
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('logs_produccion')
export class Log {
  @PrimaryGeneratedColumn()
  id: number;

  // ID del usuario que realizó la acción (viene del JWT via API Gateway)
  @Column({ nullable: true })
  usuarioId: number;

  @Column({ nullable: true })
  usuarioNombre: string;

  /**
   * modulo: en qué parte del sistema ocurrió la acción
   * Ejemplos: 'FORMULAS', 'LOTES', 'ORDENES'
   */
  @Column()
  modulo: string;

  /**
   * accion: qué hizo el usuario
   * Ejemplos: 'CREAR_FORMULA', 'FINALIZAR_LOTE', 'INICIAR_ORDEN'
   */
  @Column()
  accion: string;

  // Descripción legible de lo que pasó
  @Column({ type: 'text', nullable: true })
  descripcion: string;

  // Datos adicionales relevantes (ID del recurso afectado, etc.)
  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  fechaAccion: Date;
}
