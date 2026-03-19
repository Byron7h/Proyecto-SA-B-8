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
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Lote } from './entities/lote.entity';
import { CreateLoteDto, UpdateLoteDto, FinalizarLoteDto } from './dto/lote.dto';
import { FormulasService } from '../formulas/formulas.service';
import { LogsService } from '../log/logs.service';

@Injectable()
export class LotesService {
  constructor(
    @InjectRepository(Lote)
    private readonly loteRepository: Repository<Lote>,

    // Inyectamos FormulasService para verificar que la fórmula exista y esté activa
    private readonly formulasService: FormulasService,

    // LogsService: registra cada acción para auditoría de administradores
    private readonly logsService: LogsService,

    // Cliente NATS para emitir eventos a otros microservicios
    // Se usa al finalizar un lote para avisar a ms-quality
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  // ─── CREAR LOTE ─────────────────────────────────────────────────────────────
  async create(
    createLoteDto: CreateLoteDto,
    usuarioId?: number,
  ): Promise<Lote> {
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
      correlativo: 'TEMP', // placeholder temporal — se reemplaza abajo
    });

    const loteSaved = await this.loteRepository.save(loteTemp);

    // Generar correlativo: SIGLA-ID-AÑO
    // Ejemplo: si sigla=AFC, id=1, año=2026 → "AFC-01-2026"
    const año = new Date().getFullYear();
    const idFormateado = String(loteSaved.id).padStart(2, '0'); // "01", "02"...
    loteSaved.correlativo = `${formula.sigla}-${idFormateado}-${año}`;

    const saved = await this.loteRepository.save(loteSaved);

    // Registrar la creación del lote
    await this.logsService.registrar({
      usuarioId,
      modulo: 'LOTES',
      accion: 'CREAR_LOTE',
      descripcion: `Se creó el lote "${saved.correlativo}" para el producto "${saved.nombreProducto}"`,
      metadata: {
        loteId: saved.id,
        correlativo: saved.correlativo,
        formulaId: formula.id,
      },
    });

    return saved;
  }

  // ─── LISTAR LOTES VISIBLES EN EL APARTADO (Creado, Modificado, Rechazado) ──
  async findVisible(): Promise<Lote[]> {
    // Solo se muestran estos tres estados según el enunciado
    // Los lotes Finalizados ya pasaron a Control de Calidad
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
  async update(
    id: number,
    updateLoteDto: UpdateLoteDto,
    usuarioId?: number,
  ): Promise<Lote> {
    const lote = await this.findOne(id);

    // Si cambian la fórmula, validar que la nueva exista y esté activa
    if (updateLoteDto.formulaId && updateLoteDto.formulaId !== lote.formulaId) {
      const nuevaFormula = await this.formulasService.findOne(
        updateLoteDto.formulaId,
      );
      if (nuevaFormula.estado === 'Inactiva') {
        throw new BadRequestException(`La fórmula seleccionada está inactiva`);
      }
      lote.formula = nuevaFormula;
      lote.formulaId = nuevaFormula.id;
    }

    Object.assign(lote, {
      nombreProducto: updateLoteDto.nombreProducto ?? lote.nombreProducto,
      fechaCaducidad: updateLoteDto.fechaCaducidad ?? lote.fechaCaducidad,
      noOrden: updateLoteDto.noOrden ?? lote.noOrden,
      cantidad: updateLoteDto.cantidad ?? lote.cantidad,
      tipo: updateLoteDto.tipo ?? lote.tipo,
    });

    // Al modificar → cambiar estado a "Modificado" automáticamente
    lote.estado = 'Modificado';
    const saved = await this.loteRepository.save(lote);

    // Registrar qué se modificó y quién lo hizo
    await this.logsService.registrar({
      usuarioId,
      modulo: 'LOTES',
      accion: 'MODIFICAR_LOTE',
      descripcion: `Se modificó el lote "${saved.correlativo}"`,
      metadata: { loteId: id, cambios: updateLoteDto },
    });

    return saved;
  }

  // ─── FINALIZAR LOTE (Supervisor de Producción) ──────────────────────────────
  async finalizar(
    id: number,
    dto: FinalizarLoteDto,
    usuarioId?: number,
  ): Promise<Lote> {
    const lote = await this.findOne(id);

    lote.estado = 'Finalizado';
    if (dto.comentario) lote.comentario = dto.comentario;
    const saved = await this.loteRepository.save(lote);

    this.natsClient.emit('production.batches.finalized', {
      batchId: saved.id,
      batchNumber: saved.correlativo,
      productName: saved.nombreProducto,
      productType: saved.tipo,
      quantity: saved.cantidad,
      unit: dto.unidad ?? 'unidad',
      expirationDate:
        saved.fechaCaducidad instanceof Date
          ? saved.fechaCaducidad.toISOString()
          : new Date(saved.fechaCaducidad).toISOString(),
      performedBy: usuarioId ?? 0,
    });

    await this.logsService.registrar({
      usuarioId,
      modulo: 'LOTES',
      accion: 'FINALIZAR_LOTE',
      descripcion: `Lote "${saved.correlativo}" finalizado y notificado a Control de Calidad`,
      metadata: { loteId: id, correlativo: saved.correlativo },
    });

    return saved;
  }

  // ─── ELIMINAR LOTE ──────────────────────────────────────────────────────────
  async remove(id: number, usuarioId?: number): Promise<{ message: string }> {
    const lote = await this.findOne(id);

    // A diferencia de fórmulas, los lotes SÍ se eliminan físicamente
    await this.loteRepository.remove(lote);

    // Registrar la eliminación con el correlativo para trazabilidad
    await this.logsService.registrar({
      usuarioId,
      modulo: 'LOTES',
      accion: 'ELIMINAR_LOTE',
      descripcion: `Se eliminó el lote "${lote.correlativo}"`,
      metadata: { loteId: id, correlativo: lote.correlativo },
    });

    return { message: `Lote ${lote.correlativo} eliminado` };
  }

  // ─── RECHAZAR LOTE (desde Control de Calidad) ──────────────────────────────
  async rejectBatch(
    batchId: number,
    reason?: string,
    performedBy?: number,
  ): Promise<Lote> {
    const lote = await this.findOne(batchId);

    // Solo cambiar estado si aún no ha sido rechazado
    if (lote.estado === 'Rechazado') {
      throw new BadRequestException(
        `El lote "${lote.correlativo}" ya fue rechazado`,
      );
    }

    lote.estado = 'Rechazado';
    if (reason) {
      lote.comentario = reason;
    }

    const saved = await this.loteRepository.save(lote);

    // Registrar el rechazo para auditoría
    await this.logsService.registrar({
      usuarioId: performedBy,
      modulo: 'LOTES',
      accion: 'RECHAZAR_LOTE',
      descripcion: `Lote "${saved.correlativo}" rechazado por Control de Calidad. Razón: ${reason || 'No especificada'}`,
      metadata: { loteId: batchId, correlativo: saved.correlativo, reason },
    });

    return saved;
  }
}
