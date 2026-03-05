import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AnalyzeBatchDto } from './dto/analyze-batch.dto';
import { ReleaseBatchDto } from './dto/release-batch.dto';
import { AnalysisService } from './analysis.service';

@Controller()
/**
 * Controlador de análisis en Quality.
 * Recibe eventos NATS para registrar resultados de análisis y liberar lotes aprobados.
 */
export class AnalysisController {
  constructor(private readonly analysisService: AnalysisService) {}

  @MessagePattern('quality.batches.analyze')
  analyzeBatch(@Payload() payload: AnalyzeBatchDto) {
    const analysisService = this.analysisService as {
      analyzeBatch: (data: AnalyzeBatchDto) => Promise<Record<string, unknown>>;
    };

    return analysisService.analyzeBatch(payload);
  }

  @MessagePattern('quality.batches.release')
  releaseBatch(@Payload() payload: ReleaseBatchDto) {
    const analysisService = this.analysisService as {
      releaseBatch: (data: ReleaseBatchDto) => Promise<Record<string, unknown>>;
    };

    return analysisService.releaseBatch(payload);
  }
}
