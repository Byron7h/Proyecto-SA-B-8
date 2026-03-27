/**
 * FORMULAS CONTROLLER
 *
 * En un microservicio con NATS, los controladores NO usan @Get(), @Post(), etc.
 * En cambio usan @MessagePattern() que "escucha" un mensaje específico de NATS.
 *
 * El API Gateway enviará mensajes con estos patrones:
 *   { cmd: 'create_formula' }
 *   { cmd: 'get_formulas' }
 *   etc.
 *
 * Y este controlador los recibirá y llamará al servicio correspondiente.
 */

import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { FormulasService } from './formulas.service';
import { CreateFormulaDto, UpdateFormulaDto } from './dto/formula.dto';

@Controller()
export class FormulasController {
  constructor(private readonly formulasService: FormulasService) {}

  /**
   * @MessagePattern({ cmd: 'create_formula' })
   * Escucha cuando el API Gateway manda un mensaje con ese patrón.
   *
   * @Payload() data → es la información que viene dentro del mensaje
   * (equivalente al body en REST)
   */
  @MessagePattern({ cmd: 'create_formula' })
  create(
    @Payload() data: CreateFormulaDto & { usuarioId?: number; usuarioNombre?: string },
  ) {
    // Llama al servicio y retorna el resultado al API Gateway
    return this.formulasService.create(data, data.usuarioId, data.usuarioNombre);
  }

  @MessagePattern({ cmd: 'get_all_formulas' })
  findAll() {
    return this.formulasService.findAll();
  }

  // Este endpoint lo usará el módulo de Lotes internamente
  // para mostrar solo las fórmulas activas al crear un lote
  @MessagePattern({ cmd: 'get_active_formulas' })
  findActivas() {
    return this.formulasService.findActivas();
  }

  @MessagePattern({ cmd: 'get_formula' })
  findOne(@Payload() data: { id: number }) {
    return this.formulasService.findOne(data.id);
  }

  @MessagePattern({ cmd: 'update_formula' })
  update(
    @Payload()
    data: {
      id: number;
      updateData: UpdateFormulaDto;
      usuarioId?: number;
      usuarioNombre?: string;
    },
  ) {
    // El Gateway manda { id: 1, updateData: { nombre: "nuevo nombre" } }
    return this.formulasService.update(
      data.id,
      data.updateData,
      data.usuarioId,
      data.usuarioNombre,
    );
  }

  @MessagePattern({ cmd: 'delete_formula' })
  remove(
    @Payload() data: { id: number; usuarioId?: number; usuarioNombre?: string },
  ) {
    return this.formulasService.remove(data.id, data.usuarioId, data.usuarioNombre);
  }
}
