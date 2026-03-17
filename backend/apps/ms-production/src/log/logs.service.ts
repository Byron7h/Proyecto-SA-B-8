/**
 * LOGS SERVICE
 *
 * Se usa desde CUALQUIER otro servicio del microservicio.
 * Ejemplo: FormulasService llama a LogsService.registrar() cada vez
 * que alguien crea, modifica o elimina una fórmula.
 *
 * No tiene lógica compleja — solo guarda y consulta.
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Log } from './entities/log.entity';

// Interfaz para tipar los datos al registrar un log
export interface RegistrarLogDto {
  usuarioId?: number;
  usuarioNombre?: string;
  modulo: string;
  accion: string;
  descripcion?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class LogsService {
  constructor(
    @InjectRepository(Log)
    private readonly logRepository: Repository<Log>,
  ) {}

  // Guardar un nuevo log — se llama desde otros servicios
  async registrar(data: RegistrarLogDto): Promise<void> {
    const log = this.logRepository.create(data);
    await this.logRepository.save(log);
  }

  // Obtener todos los logs (para administradores)
  async findAll(): Promise<Log[]> {
    return await this.logRepository.find({
      order: { fechaAccion: 'DESC' },
    });
  }

  // Filtrar logs por módulo
  async findByModulo(modulo: string): Promise<Log[]> {
    return await this.logRepository.find({
      where: { modulo },
      order: { fechaAccion: 'DESC' },
    });
  }
}
