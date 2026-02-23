import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AssignBatchDto } from './dto/assign-batch.dto';
import { ListBatchesDto } from './dto/list-batches.dto';
import { NotifyBatchDto } from './dto/notify-batch.dto';
import { SamplingService } from './sampling.service';

@Controller()
/**
 * Controlador de muestreo en Quality.
 * Recibe eventos NATS para registrar lotes, listar lotes y asignarlos a análisis.
 */
export class SamplingController {
  constructor(private readonly samplingService: SamplingService) {}

  @MessagePattern('quality.batches.notify')
  notifyBatch(@Payload() payload: NotifyBatchDto) {
    return this.samplingService.notifyBatch(payload);
  }

  @MessagePattern('quality.batches.list')
  listBatches(@Payload() payload: ListBatchesDto) {
    return this.samplingService.listBatches(payload);
  }

  @MessagePattern('quality.batches.assign')
  assignBatch(@Payload() payload: AssignBatchDto) {
    return this.samplingService.assignBatch(payload);
  }
}
