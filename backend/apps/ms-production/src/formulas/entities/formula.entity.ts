/**
 * FORMULA ENTITY
 *
 * Una "entidad" en TypeORM es la representación de una tabla en la base de datos.
 * Cada campo con @Column() se convierte en una columna.
 *
 * Esta entidad mapea la tabla "formulas" en PostgreSQL.
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';

// @Entity() le dice a TypeORM que esta clase ES una tabla
@Entity('formulas')
export class Formula {
  // @PrimaryGeneratedColumn() crea un ID autoincremental (1, 2, 3...)
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  nombre: string;

  /**
   * SIGLA: se usará para generar el correlativo de los lotes
   * Ejemplo: si sigla = "AFC", el lote será "AFC-01-2026"
   */
  @Column({ length: 20, unique: true })
  sigla: string;

  /**
   * compuestos: lista de ingredientes/compuestos de la fórmula
   * Se guarda como JSON en la base de datos (array de strings o de objetos)
   */
  @Column({ type: 'jsonb', default: [] })
  compuestos: string[];

  /**
   * estado: controla si la fórmula está disponible para usarse en lotes
   * Activa = se puede usar | Inactiva = "eliminada" (no se borra físicamente)
   */
  @Column({ default: 'Activa' })
  estado: string; // 'Activa' | 'Inactiva'

  // @CreateDateColumn() se llena automáticamente con la fecha actual al crear
  @CreateDateColumn()
  fechaCreacion: Date;
}
