/**
 * FORMULAS SERVICE
 *
 * Aquí va TODA la lógica de negocio.
 * El controlador solo recibe el mensaje y llama al servicio.
 * El servicio habla con la base de datos (via TypeORM).
 *
 * Reglas de negocio según el enunciado:
 * - Solo el "Supervisor de Producción" puede gestionar fórmulas (esto se valida en el API Gateway con JWT)
 * - Eliminar = cambiar estado a "Inactiva" (NO borrar de la BD)
 * - Al crear lotes, no mostrar fórmulas inactivas
 */

import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Formula } from './entities/formula.entity';
import { CreateFormulaDto, UpdateFormulaDto } from './dto/formula.dto';
import { LogsService } from '../log/logs.service';

@Injectable()
export class FormulasService {
  /**
   * @InjectRepository(Formula) inyecta el repositorio de TypeORM
   * que nos permite hacer operaciones CRUD sobre la tabla "formulas"
   *
   * LogsService: registra cada acción importante para que los
   * administradores puedan auditar quién hizo qué y cuándo
   */
  constructor(
    @InjectRepository(Formula)
    private readonly formulaRepository: Repository<Formula>,
    private readonly logsService: LogsService,
  ) {}

  // ─── CREAR FÓRMULA ─────────────────────────────────────────────────────────
  async create(
    createFormulaDto: CreateFormulaDto,
    usuarioId?: number,
    usuarioNombre?: string,
  ): Promise<Formula> {
    // Verificar que no exista una fórmula con la misma sigla
    const existe = await this.formulaRepository.findOne({
      where: { sigla: createFormulaDto.sigla },
    });

    if (existe) {
      // ConflictException → HTTP 409
      throw new ConflictException(
        `Ya existe una fórmula con la sigla "${createFormulaDto.sigla}"`,
      );
    }

    // formulaRepository.create() construye el objeto (no guarda aún)
    const formula = this.formulaRepository.create({
      ...createFormulaDto,
      estado: createFormulaDto.estado || 'Activa', // Por defecto Activa
    });

    // .save() guarda en la base de datos
    const saved = await this.formulaRepository.save(formula);

    // Registrar la acción — el usuarioId viene del JWT procesado en el Gateway
    await this.logsService.registrar({
      usuarioId,
      usuarioNombre,
      modulo: 'FORMULAS',
      accion: 'CREAR_FORMULA',
      descripcion: `Se creó la fórmula "${saved.nombre}" con sigla ${saved.sigla}`,
      metadata: { formulaId: saved.id, sigla: saved.sigla },
    });

    return saved;
  }

  // ─── LISTAR FÓRMULAS ────────────────────────────────────────────────────────
  async findAll(): Promise<Formula[]> {
    // Traer TODAS las fórmulas (activas e inactivas) para el admin
    return await this.formulaRepository.find({
      order: { fechaCreacion: 'DESC' },
    });
  }

  // ─── LISTAR SOLO ACTIVAS (para usarse en creación de lotes) ────────────────
  async findActivas(): Promise<Formula[]> {
    // No se loguea porque es solo una consulta, no una acción del usuario
    return await this.formulaRepository.find({
      where: { estado: 'Activa' },
      order: { nombre: 'ASC' },
    });
  }

  // ─── BUSCAR UNA FÓRMULA POR ID ──────────────────────────────────────────────
  async findOne(id: number): Promise<Formula> {
    const formula = await this.formulaRepository.findOne({ where: { id } });

    if (!formula) {
      // NotFoundException → HTTP 404
      throw new NotFoundException(`Fórmula con ID ${id} no encontrada`);
    }

    return formula;
  }

  // ─── MODIFICAR FÓRMULA ──────────────────────────────────────────────────────
  async update(
    id: number,
    updateFormulaDto: UpdateFormulaDto,
    usuarioId?: number,
    usuarioNombre?: string,
  ): Promise<Formula> {
    const formula = await this.findOne(id); // Lanza 404 si no existe

    // Si cambian la sigla, verificar que no esté en uso por otra fórmula
    if (updateFormulaDto.sigla && updateFormulaDto.sigla !== formula.sigla) {
      const siglaDuplicada = await this.formulaRepository.findOne({
        where: { sigla: updateFormulaDto.sigla },
      });
      if (siglaDuplicada) {
        throw new ConflictException(
          `La sigla "${updateFormulaDto.sigla}" ya está en uso`,
        );
      }
    }

    // Object.assign mezcla los cambios en el objeto existente
    Object.assign(formula, updateFormulaDto);
    const saved = await this.formulaRepository.save(formula);

    // Registrar qué campos cambió y quién — útil para auditoría
    await this.logsService.registrar({
      usuarioId,
      usuarioNombre,
      modulo: 'FORMULAS',
      accion: 'MODIFICAR_FORMULA',
      descripcion: `Se modificó la fórmula "${saved.nombre}"`,
      metadata: { formulaId: id, cambios: updateFormulaDto },
    });

    return saved;
  }

  // ─── ELIMINAR FÓRMULA (soft delete = cambiar estado) ───────────────────────
  async remove(
    id: number,
    usuarioId?: number,
    usuarioNombre?: string,
  ): Promise<{ message: string }> {
    const formula = await this.findOne(id);

    // NO hacemos DELETE en BD, solo cambiamos el estado (trazabilidad)
    // Así podemos saber que existió y quién la desactivó
    formula.estado = 'Inactiva';
    await this.formulaRepository.save(formula);

    // Registrar la desactivación — crítico para auditoría
    await this.logsService.registrar({
      usuarioId,
      usuarioNombre,
      modulo: 'FORMULAS',
      accion: 'ELIMINAR_FORMULA',
      descripcion: `Se desactivó la fórmula "${formula.nombre}" (soft delete)`,
      metadata: { formulaId: id },
    });

    return { message: `Fórmula "${formula.nombre}" desactivada correctamente` };
  }
}