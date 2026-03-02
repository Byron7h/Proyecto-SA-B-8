/**
 * LOTE ENTITY
 *
 * Representa un lote de producción.
 * El correlativo sigue el formato: SIGLA_FORMULA-ID-AÑO
 * Ejemplo: AFC-01-2026
 *
 * Estados posibles según el enunciado:
 * - Creado      → recién creado por el Asistente de Planta
 * - Modificado  → fue editado después de crearse
 * - Rechazado   → Control de Calidad lo rechazó (vuelve a producción)
 * - Finalizado  → Supervisor de Producción lo finalizó
 * - Analizando  → Control de Calidad lo está analizando
 * - Aprobado    → Control de Calidad lo aprobó
 * - Liberado    → Listo para pasar a Inventario
 * - Inventariado → Ya fue trasladado a Inventario
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Formula } from '../../formulas/entities/formula.entity';

@Entity('lotes')
export class Lote {
  @PrimaryGeneratedColumn()
  id: number;

  /**
   * correlativo: se genera automáticamente al crear el lote
   * Formato: SIGLA-ID-AÑO → AFC-01-2026
   */
  @Column({ unique: true })
  correlativo: string;

  @Column({ length: 150 })
  nombreProducto: string;

  @CreateDateColumn()
  fechaCreacion: Date;

  @Column({ type: 'date' })
  fechaCaducidad: Date;

  /**
   * noOrden: número de orden de producción al que pertenece este lote
   * Referencia al formato PLN-ID-AÑO del módulo de planificación
   */
  @Column({ length: 50, nullable: true })
  noOrden: string;

  @Column({ type: 'int' })
  cantidad: number;

  /**
   * tipo: por ejemplo "Tableta", "Jarabe", "Cápsula", etc.
   */
  @Column({ length: 50 })
  tipo: string;

  @Column({ default: 'Creado' })
  estado: string;

  /**
   * Relación Many-to-One: muchos lotes pueden usar la misma fórmula
   * @ManyToOne hace la relación en la BD (FK formula_id en la tabla lotes)
   */
  @ManyToOne(() => Formula, { eager: true })
  @JoinColumn({ name: 'formula_id' })
  formula: Formula;

  // Guardamos el ID de la fórmula también directamente para facilitar consultas
  @Column({ name: 'formula_id' })
  formulaId: number;

  // Comentario al finalizar o cuando Control de Calidad rechaza
  @Column({ type: 'text', nullable: true })
  comentario: string;
}
