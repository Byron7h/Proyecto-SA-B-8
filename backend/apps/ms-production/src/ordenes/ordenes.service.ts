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

@Injectable()
export class OrdenesService {
  constructor(
    @InjectRepository(OrdenProduccion)
    private readonly ordenRepository: Repository<OrdenProduccion>,
  ) {}

  // ─── RECIBIR ORDEN DESDE PLANIFICACIÓN (via NATS event) ────────────────────
  // Cuando Planificación envía una orden a producción, este método la guarda
  async recibirOrden(data: {
    noOrden: string;
    descripcion: string;
    productoAProducir: string;
    fechaLimite: string;
  }): Promise<OrdenProduccion> {
    // Verificar que no exista ya
    const existe = await this.ordenRepository.findOne({
      where: { noOrden: data.noOrden },
    });
    if (existe) return existe; // Idempotente: si ya existe, no la duplicamos

    const orden = this.ordenRepository.create({
      ...data,
      fechaLimite: new Date(data.fechaLimite),
      estado: 'Para producir',
    });

    return await this.ordenRepository.save(orden);
  }

  // ─── LISTAR ÓRDENES "Para producir" y "Produciendo" ────────────────────────
  async findParaProducir(): Promise<OrdenProduccion[]> {
    // Primero marcar las caducadas (por si el cron no corrió)
    await this.marcarCaducadas();

    return await this.ordenRepository.find({
      where: [{ estado: 'Para producir' }, { estado: 'Produciendo' }],
      order: { fechaLimite: 'ASC' }, // Las más urgentes primero
    });
  }

  // ─── INICIAR ORDEN (estado → "Produciendo") ─────────────────────────────────
  async iniciar(id: number): Promise<OrdenProduccion> {
    const orden = await this.findOne(id);
    orden.estado = 'Produciendo';
    return await this.ordenRepository.save(orden);
  }

  // ─── FINALIZAR ORDEN ─────────────────────────────────────────────────────────
  async finalizar(
    id: number,
    data: { noLote: string; comentario: string },
  ): Promise<OrdenProduccion> {
    const orden = await this.findOne(id);
    orden.estado = 'Finalizada';
    orden.noLote = data.noLote;
    orden.comentarioFinalizacion = data.comentario;
    return await this.ordenRepository.save(orden);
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
