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
import { OrdenProduccion } from '../ordenes/entities/orden.entity';

@Injectable()
export class LotesService {
  constructor(
    @InjectRepository(Lote)
    private readonly loteRepository: Repository<Lote>,

    @InjectRepository(OrdenProduccion)
    private readonly ordenRepository: Repository<OrdenProduccion>,

    // Inyectamos FormulasService para verificar que la fórmula exista y esté activa
    private readonly formulasService: FormulasService,

    // LogsService: registra cada acción para auditoría de administradores
    private readonly logsService: LogsService,

    // Cliente NATS para emitir eventos a otros microservicios
    // Se usa al finalizar un lote para avisar a ms-quality
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  private normalizarTipoProducto(tipo: string): string {
    const base = tipo
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9]+/g, '_')
      .toUpperCase();

    const alias: Record<string, string> = {
      TABLETAS: 'TABLETA',
      CAPSULAS: 'CAPSULA',
      CREMAS: 'CREMA',
      JARABES: 'JARABE',
      INYECTABLES: 'INYECTABLE',
      SOLUCIONES: 'SOLUCION',
      GELES: 'GEL',
    };

    return alias[base] ?? base;
  }

  private validarFechaCaducidadNoVencida(fechaCaducidad: string | Date): void {
    const fecha = new Date(fechaCaducidad);
    if (Number.isNaN(fecha.getTime())) {
      throw new BadRequestException('La fecha de caducidad no es valida');
    }

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    fecha.setHours(0, 0, 0, 0);

    if (fecha < hoy) {
      throw new BadRequestException(
        'La fecha de caducidad no puede ser anterior a hoy',
      );
    }
  }

  // ─── CREAR LOTE ─────────────────────────────────────────────────────────────
  async create(
    createLoteDto: CreateLoteDto,
    usuarioId?: number,
    usuarioNombre?: string,
  ): Promise<Lote> {
    this.validarFechaCaducidadNoVencida(createLoteDto.fechaCaducidad);

    const formula = await this.formulasService.findOne(createLoteDto.formulaId);

    let ordenAsociada: OrdenProduccion | null = null;
    const noOrdenNormalizado = createLoteDto.noOrden?.trim();

    if (noOrdenNormalizado) {
      ordenAsociada = await this.ordenRepository.findOne({
        where: { noOrden: noOrdenNormalizado },
      });

      if (!ordenAsociada) {
        throw new BadRequestException(
          `La orden "${noOrdenNormalizado}" no existe en produccion`,
        );
      }

      if (ordenAsociada.estado === 'Caducada' || ordenAsociada.estado === 'Finalizada') {
        throw new BadRequestException(
          `La orden "${noOrdenNormalizado}" no permite nuevos lotes por su estado actual`,
        );
      }

      // Nota: Se permite N lotes por 1 orden (relación N a 1)
      // No hay restricción de "orden ya tiene un lote"
      // Cada lote es un intento independiente de producción
    }

    const nombreProductoDesdeOrden =
      ordenAsociada?.productoAProducir?.trim() || createLoteDto.nombreProducto;
    const cantidadDesdeOrden = ordenAsociada?.cantidad ?? createLoteDto.cantidad;

    // Regla: no se pueden usar fórmulas inactivas
    if (formula.estado === 'Inactiva') {
      throw new BadRequestException(
        `La fórmula "${formula.nombre}" está inactiva y no puede usarse`,
      );
    }

    // Guardar temporalmente para obtener el ID y generar el correlativo
    const loteTemp = this.loteRepository.create({
      ...createLoteDto,
      nombreProducto: nombreProductoDesdeOrden,
      cantidad: cantidadDesdeOrden,
      tipo: this.normalizarTipoProducto(createLoteDto.tipo),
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

    if (ordenAsociada) {
      ordenAsociada.noLote = saved.correlativo;
      if (ordenAsociada.estado === 'Para producir') {
        ordenAsociada.estado = 'Produciendo';
      }
      await this.ordenRepository.save(ordenAsociada);
    }

    // Registrar la creación del lote
    await this.logsService.registrar({
      usuarioId,
      usuarioNombre,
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
    usuarioNombre?: string,
  ): Promise<Lote> {
    const lote = await this.findOne(id);

    if (lote.estado === 'Rechazado') {
      throw new BadRequestException(
        'Este lote fue rechazado por calidad. Debes crear un NUEVO lote desde la orden.',
      );
    }

    if (updateLoteDto.fechaCaducidad) {
      this.validarFechaCaducidadNoVencida(updateLoteDto.fechaCaducidad);
    }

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
      tipo: updateLoteDto.tipo
        ? this.normalizarTipoProducto(updateLoteDto.tipo)
        : lote.tipo,
    });

    // Al modificar → cambiar estado a "Modificado" automáticamente
    lote.estado = 'Modificado';
    const saved = await this.loteRepository.save(lote);

    // Registrar qué se modificó y quién lo hizo
    await this.logsService.registrar({
      usuarioId,
      usuarioNombre,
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
    usuarioNombre?: string,
  ): Promise<Lote> {
    const lote = await this.findOne(id);

    if (lote.estado === 'Rechazado') {
      throw new BadRequestException(
        'No se puede volver a finalizar un lote rechazado. Crea un nuevo lote para la orden.',
      );
    }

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
      usuarioNombre,
      modulo: 'LOTES',
      accion: 'FINALIZAR_LOTE',
      descripcion: `Lote "${saved.correlativo}" finalizado y notificado a Control de Calidad`,
      metadata: { loteId: id, correlativo: saved.correlativo },
    });

    return saved;
  }

  // ─── ELIMINAR LOTE ──────────────────────────────────────────────────────────
  async remove(
    id: number,
    usuarioId?: number,
    usuarioNombre?: string,
  ): Promise<{ message: string }> {
    const lote = await this.findOne(id);

    // A diferencia de fórmulas, los lotes SÍ se eliminan físicamente
    await this.loteRepository.remove(lote);

    // Registrar la eliminación con el correlativo para trazabilidad
    await this.logsService.registrar({
      usuarioId,
      usuarioNombre,
      modulo: 'LOTES',
      accion: 'ELIMINAR_LOTE',
      descripcion: `Se eliminó el lote "${lote.correlativo}"`,
      metadata: { loteId: id, correlativo: lote.correlativo },
    });

    return { message: `Lote ${lote.correlativo} eliminado` };
  }

  // ─── RECHAZO DESDE CONTROL DE CALIDAD ───────────────────────────────────────
  /**
   * Evento emitido por ms-quality cuando rechaza un lote durante el análisis.
   * Cambia el estado del lote a "Rechazado" y devuelve la orden a "Para producir"
   * para que el Asistente pueda crear un NUEVO lote (intento de producción diferente).
   *
   * Flujo:
   * - Lote rechazado → estado "Rechazado"
   * - Orden vuelve a "Para producir" (permite crear nuevo lote)
   * - El Asistente crea Lote 2, y el ciclo reinicia
   */
  async rejectFromQuality(data: {
    batchId: number;
    batchNumber: string;
    reason: string;
  }): Promise<{ lote: Lote; orden: OrdenProduccion }> {
    const lote = await this.findOne(data.batchId);

    // El lote está en "Analizando" cuando llega este evento
    // Lo cambiamos a "Rechazado" guardando el motivo
    lote.estado = 'Rechazado';
    lote.comentario = data.reason;
    const loteSaved = await this.loteRepository.save(lote);

    // Buscar la orden asociada y devolverla a "Para producir"
    // Esto permite al Asistente crear un nuevo lote sin esperar a supervisor
    let ordenAsociada: OrdenProduccion | null = null;
    if (lote.noOrden) {
      ordenAsociada = await this.ordenRepository.findOne({
        where: { noOrden: lote.noOrden },
      });
      if (ordenAsociada) {
        ordenAsociada.estado = 'Para producir';
        await this.ordenRepository.save(ordenAsociada);
      }
    }

    // Registrar el rechazo para auditoría
    await this.logsService.registrar({
      modulo: 'LOTES',
      accion: 'LOTE_RECHAZADO_CALIDAD',
      descripcion: `Lote "${loteSaved.correlativo}" rechazado por Control de Calidad: ${data.reason}. Orden "${lote.noOrden}" devuelta a "Para producir" y mantiene el lote asociado hasta reinicio manual.`,
      metadata: {
        loteId: loteSaved.id,
        correlativo: loteSaved.correlativo,
        noOrden: lote.noOrden,
        razonRechazo: data.reason,
      },
    });

    return { lote: loteSaved, orden: ordenAsociada || {} as OrdenProduccion };
  }

  // ─── APROBACIÓN DESDE CONTROL DE CALIDAD ────────────────────────────────────
  async approveFromQuality(data: {
    batchId: number;
    batchNumber: string;
    note?: string;
  }): Promise<Lote> {
    const lote = await this.findOne(data.batchId);

    lote.estado = 'Aprobado';
    if (data.note) {
      lote.comentario = data.note;
    }

    const saved = await this.loteRepository.save(lote);

    await this.logsService.registrar({
      modulo: 'LOTES',
      accion: 'LOTE_APROBADO_CALIDAD',
      descripcion: `Lote "${saved.correlativo}" aprobado por Control de Calidad`,
      metadata: {
        loteId: saved.id,
        correlativo: saved.correlativo,
        noOrden: saved.noOrden,
      },
    });

    return saved;
  }
}