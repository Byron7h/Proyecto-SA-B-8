/**
 * ORDENES SERVICE
 *
 * Gestión de órdenes de producción.
 *
 * IMPORTANTE - Lógica de caducidad:
 * Hay dos formas de manejar las órdenes caducadas:
 * 1. Con un CRON JOB que revisa periódicamente (recomendado en producción)
 * 2. Revisando al momento de listar (más simple para este proyecto)
 *
 * Usaremos ambos: cron job para cambiar el estado y también verificamos al listar.
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { OrdenProduccion } from './entities/orden.entity';
import { Cron, CronExpression } from '@nestjs/schedule';
import { LogsService } from '../log/logs.service';

@Injectable()
export class OrdenesService {
  constructor(
    @InjectRepository(OrdenProduccion)
    private readonly ordenRepository: Repository<OrdenProduccion>,

    // LogsService: registra las acciones de iniciar y finalizar órdenes
    private readonly logsService: LogsService,
  ) {}

  // ─── RECIBIR ORDEN DESDE PLANIFICACIÓN (via NATS event) ────────────────────
  // Cuando Planificación envía una orden a producción, este método la guarda.
  // No registramos log aquí porque la acción la hizo ms-planning, no un usuario de producción
  async recibirOrden(data: {
    noOrden: string;
    descripcion: string;
    productoAProducir: string;
    fechaLimite: string;
  }): Promise<OrdenProduccion> {
    // Verificar que no exista ya (idempotencia)
    // Si ms-planning manda el mismo evento dos veces, no se duplica la orden
    const existe = await this.ordenRepository.findOne({
      where: { noOrden: data.noOrden },
    });
    if (existe) return existe; // Idempotente: si ya existe, no la duplicamos

    const orden = this.ordenRepository.create({
      ...data,
      fechaLimite: new Date(data.fechaLimite),
      estado: 'Para producir',
    });

    const saved = await this.ordenRepository.save(orden);

    // Log: registrar que llego una orden desde Planificacion
    // No tiene usuarioId porque la accion la hizo ms-planning, no un usuario directo
    await this.logsService.registrar({
      modulo: 'ORDENES',
      accion: 'RECIBIR_ORDEN',
      descripcion: `Se recibio la orden "${saved.noOrden}" desde Planificacion para producir "${saved.productoAProducir}"`,
      metadata: {
        ordenId: saved.id,
        noOrden: saved.noOrden,
        fechaLimite: data.fechaLimite,
      },
    });

    return saved;
  }

  // ─── LISTAR ÓRDENES "Para producir" y "Produciendo" ────────────────────────
  async findParaProducir(): Promise<OrdenProduccion[]> {
    // Primero marcar las caducadas (por si el cron no corrió aún)
    await this.marcarCaducadas();

    return await this.ordenRepository.find({
      where: [{ estado: 'Para producir' }, { estado: 'Produciendo' }],
      order: { fechaLimite: 'ASC' }, // Las más urgentes primero
    });
  }

  // ─── INICIAR ORDEN (estado → "Produciendo") ─────────────────────────────────
  async iniciar(id: number, usuarioId?: number): Promise<OrdenProduccion> {
    const orden = await this.findOne(id);
    orden.estado = 'Produciendo';
    const saved = await this.ordenRepository.save(orden);

    // Registrar quién inició la orden y cuándo
    await this.logsService.registrar({
      usuarioId,
      modulo: 'ORDENES',
      accion: 'INICIAR_ORDEN',
      descripcion: `Se inició la orden "${saved.noOrden}" para producir "${saved.productoAProducir}"`,
      metadata: { ordenId: id, noOrden: saved.noOrden },
    });

    return saved;
  }

  // ─── FINALIZAR ORDEN ─────────────────────────────────────────────────────────
  async finalizar(
    id: number,
    data: { noLote: string; comentario: string },
    usuarioId?: number,
  ): Promise<OrdenProduccion> {
    const orden = await this.findOne(id);
    orden.estado = 'Finalizada';
    // sacar los datos del lote 
    orden.noLote = data.noLote;
    orden.comentarioFinalizacion = data.comentario;
    const saved = await this.ordenRepository.save(orden);

    // Registrar la finalización con el número de lote asociado
    await this.logsService.registrar({
      usuarioId,
      modulo: 'ORDENES',
      accion: 'FINALIZAR_ORDEN',
      descripcion: `Se finalizó la orden "${saved.noOrden}" con el lote "${data.noLote}"`,
      metadata: { ordenId: id, noOrden: saved.noOrden, noLote: data.noLote },
    });

    return saved;
  }

  async findOne(id: number): Promise<OrdenProduccion> {
    const orden = await this.ordenRepository.findOne({ where: { id } });
    if (!orden) throw new NotFoundException(`Orden ${id} no encontrada`);
    return orden;
  }

  // ─── CRON JOB: marca órdenes caducadas cada minuto ──────────────────────────
  /**
   * @Cron(CronExpression.EVERY_MINUTE) ejecuta este método cada minuto.
   * Requiere importar ScheduleModule en AppModule.
   *
   * Busca órdenes con fechaLimite ya vencida que no estén finalizadas/caducadas
   * y las marca como "Caducada".
   *
   * No registramos log individual por orden aquí porque puede haber muchas
   * órdenes caducando al mismo tiempo y generaría demasiados logs.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async marcarCaducadas(): Promise<void> {
    const ahora = new Date();

    // LessThan(ahora) → WHERE fecha_limite < ahora
    const ordenesVencidas = await this.ordenRepository.find({
      where: [
        { estado: 'Para producir', fechaLimite: LessThan(ahora) },
        { estado: 'Produciendo', fechaLimite: LessThan(ahora) },
      ],
    });

    for (const orden of ordenesVencidas) {
      orden.estado = 'Caducada';
      await this.ordenRepository.save(orden);
      console.log(`⚠️ Orden ${orden.noOrden} marcada como Caducada`);
    }
  }
}
