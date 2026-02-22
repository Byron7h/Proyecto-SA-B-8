/**
 * LOTES SERVICE
 *
 * Lógica de negocio para los lotes de producción.
 *
 * Reglas importantes según el enunciado:
 * 1. Solo mostrar fórmulas ACTIVAS al crear un lote
 * 2. Correlativo: SIGLA_FORMULA-ID-AÑO (AFC-01-2026)
 * 3. Al crear → estado "Creado"
 * 4. Solo mostrar lotes con estados: Creado, Modificado, Rechazado
 * 5. Finalizar lote → cambia a "Finalizado" (solo Supervisor de Producción)
 * 6. Modificar → cambia estado a "Modificado"
 * 7. Eliminar → elimina físicamente (el enunciado no especifica soft delete para lotes)
 */

import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lote } from './entities/lote.entity';
import { CreateLoteDto, UpdateLoteDto, FinalizarLoteDto } from './dto/lote.dto';
import { FormulasService } from '../formulas/formulas.service';

@Injectable()
export class LotesService {
  constructor(
    @InjectRepository(Lote)
    private readonly loteRepository: Repository<Lote>,

    // Inyectamos FormulasService para verificar que la fórmula exista y esté activa
    private readonly formulasService: FormulasService,
  ) {}

  // ─── CREAR LOTE ─────────────────────────────────────────────────────────────
  async create(createLoteDto: CreateLoteDto): Promise<Lote> {
    const formula = await this.formulasService.findOne(createLoteDto.formulaId);

    // Regla: no se pueden usar fórmulas inactivas
    if (formula.estado === 'Inactiva') {
      throw new BadRequestException(
        `La fórmula "${formula.nombre}" está inactiva y no puede usarse`,
      );
    }

    // Guardar temporalmente para obtener el ID y generar el correlativo
    const loteTemp = this.loteRepository.create({
      ...createLoteDto,
      formula,
      estado: 'Creado',
      correlativo: 'TEMP', // placeholder temporal
    });

    const loteSaved = await this.loteRepository.save(loteTemp);

    // Generar correlativo: SIGLA-ID-AÑO
    const año = new Date().getFullYear();
    const idFormateado = String(loteSaved.id).padStart(2, '0'); // "01", "02"...
    loteSaved.correlativo = `${formula.sigla}-${idFormateado}-${año}`;

    return await this.loteRepository.save(loteSaved);
  }

  // ─── LISTAR LOTES VISIBLES EN EL APARTADO (Creado, Modificado, Rechazado) ──
  async findVisible(): Promise<Lote[]> {
    return await this.loteRepository.find({
      where: [
        { estado: 'Creado' },
        { estado: 'Modificado' },
        { estado: 'Rechazado' },
      ],
      order: { fechaCreacion: 'DESC' },
    });
  }

  // ─── LISTAR TODOS (para admin / auditoría) ──────────────────────────────────
  async findAll(): Promise<Lote[]> {
    return await this.loteRepository.find({
      order: { fechaCreacion: 'DESC' },
    });
  }

  // ─── BUSCAR LOTES POR ESTADO (útil para Control de Calidad) ─────────────────
  // Control de Calidad necesita ver los lotes en estado "Finalizado"
  async findByEstado(estado: string): Promise<Lote[]> {
    return await this.loteRepository.find({ where: { estado } });
  }

  // ─── BUSCAR UN LOTE ─────────────────────────────────────────────────────────
  async findOne(id: number): Promise<Lote> {
    const lote = await this.loteRepository.findOne({ where: { id } });
    if (!lote) throw new NotFoundException(`Lote con ID ${id} no encontrado`);
    return lote;
  }

  // ─── MODIFICAR LOTE ─────────────────────────────────────────────────────────
  async update(id: number, updateLoteDto: UpdateLoteDto): Promise<Lote> {
    const lote = await this.findOne(id);

    // Si cambian la fórmula, validar que la nueva exista y esté activa
    if (updateLoteDto.formulaId && updateLoteDto.formulaId !== lote.formulaId) {
      const nuevaFormula = await this.formulasService.findOne(
        updateLoteDto.formulaId,
      );
      if (nuevaFormula.estado === 'Inactiva') {
        throw new BadRequestException(
          `La fórmula seleccionada está inactiva`,
        );
      }
      lote.formula = nuevaFormula;
      lote.formulaId = nuevaFormula.id;
    }

    Object.assign(lote, {
      nombreProducto: updateLoteDto.nombreProducto ?? lote.nombreProducto,
      fechaCaducidad: updateLoteDto.fechaCaducidad ?? lote.fechaCaducidad,
      noOrden: updateLoteDto.noOrden ?? lote.noOrden,
      cantidad: updateLoteDto.cantidad ?? lote.cantidad,
    });

    // Al modificar → cambiar estado a "Modificado"
    lote.estado = 'Modificado';

    return await this.loteRepository.save(lote);
  }

  // ─── FINALIZAR LOTE (Supervisor de Producción) ──────────────────────────────
  async finalizar(id: number, dto: FinalizarLoteDto): Promise<Lote> {
    const lote = await this.findOne(id);

    lote.estado = 'Finalizado';
    if (dto.comentario) lote.comentario = dto.comentario;

    return await this.loteRepository.save(lote);
  }

  // ─── ELIMINAR LOTE ──────────────────────────────────────────────────────────
  async remove(id: number): Promise<{ message: string }> {
    const lote = await this.findOne(id);
    await this.loteRepository.remove(lote);
    return { message: `Lote ${lote.correlativo} eliminado` };
  }
}
