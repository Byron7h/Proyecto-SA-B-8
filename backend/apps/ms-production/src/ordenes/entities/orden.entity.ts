/**
 * ORDEN ENTITY
 *
 * Las órdenes vienen del módulo de PLANIFICACIÓN con estado "Para producir".
 * Este módulo de producción las recibe y las gestiona.
 *
 * Estados de una orden en producción:
 * - "Para producir"  → llegó desde planificación, visible para el Supervisor
 * - "Produciendo"    → el Supervisor le dio "Iniciar"
 * - "Finalizada"     → el Supervisor ingresó el número de lote y comentario
 * - "Caducada"       → venció el tiempo límite (automático)
 *
 * OJO: las órdenes se crean en el microservicio de Planificación.
 * Este microservicio solo las RECIBE y cambia su estado.
 * Por eso usamos un evento de NATS para sincronización.
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('ordenes_produccion')
export class OrdenProduccion {
  @PrimaryGeneratedColumn()
  id: number;

  /**
   * noOrden: viene del microservicio de Planificación
   * Formato: PLN-ID-AÑO (ej: PLN-01-2026)
   */
  @Column({ unique: true })
  noOrden: string;

  @Column({ type: 'text' })
  descripcion: string;

  @Column({ length: 150 })
  productoAProducir: string;

  @Column({ type: 'int', default: 1 })
  cantidad: number;

  @CreateDateColumn()
  fechaCreacion: Date;

  /**
   * fechaLimite: si la orden pasa esta fecha sin ser "Finalizada",
   * debe cambiar su estado a "Caducada" y dejar de mostrarse.
   * En el frontend se mostrará en ROJO si está próxima a caducar.
   */
  @Column({ type: 'timestamp' })
  fechaLimite: Date;

  @Column({ default: 'Para producir' })
  estado: string;

  // Se llena al finalizar la orden
  @Column({ type: 'varchar', length: 80, nullable: true })
  noLote: string | null;

  @Column({ type: 'text', nullable: true })
  comentarioFinalizacion: string | null;
}
