import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_QUALITY_SERVICE } from '../config/services';
import {
  AnalyzeQualityBatchDto,
  AssignQualityBatchDto,
  ListQualityBatchesQueryDto,
  ListQualityLogsQueryDto,
  ReleaseQualityBatchDto,
} from './dto/quality.dto';

@Controller('quality')
export class QualityController {
  constructor(
    @Inject(MS_QUALITY_SERVICE)
    private readonly msQualityClient: ClientProxy,
  ) {}

  @Get('batches')
  listBatches(@Query() query: ListQualityBatchesQueryDto) {
    return this.forward('quality.batches.list', {
      status: query.status,
      assignedTo: query.assignedTo,
    });
  }

  @Patch('batches/:id/assign')
  assignBatch(
    @Param('id', ParseIntPipe) batchReferenceId: number,
    @Body() body: AssignQualityBatchDto,
  ) {
    return this.forward('quality.batches.assign', {
      batchReferenceId,
      operatorId: body.operatorId,
      performedBy: body.performedBy,
      comment: body.comment,
    });
  }

  @Patch('batches/:id/analyze')
  analyzeBatch(
    @Param('id', ParseIntPipe) batchReferenceId: number,
    @Body() body: AnalyzeQualityBatchDto,
  ) {
    return this.forward('quality.batches.analyze', {
      batchReferenceId,
      analystId: body.analystId,
      decision: body.decision,
      analysisType: body.analysisType,
      results: body.results,
      comments: body.comments,
      skipAssignmentCheck: body.skipAssignmentCheck,
    });
  }

  @Patch('batches/:id/release')
  releaseBatch(
    @Param('id', ParseIntPipe) batchReferenceId: number,
    @Body() body: ReleaseQualityBatchDto,
  ) {
    return this.forward('quality.batches.release', {
      batchReferenceId,
      performedBy: body.performedBy,
      comment: body.comment,
    });
  }

  @Get('logs')
  listLogs(@Query() query: ListQualityLogsQueryDto) {
    return this.forward('quality.logs.list', query as object);
  }

  private async forward(pattern: string, payload: object) {
    try {
      return await firstValueFrom(
        this.msQualityClient.send<Record<string, unknown>>(pattern, payload),
      );
    } catch (error) {
      throw mapRpcError(error, 'Error al comunicarse con ms-quality');
    }
  }
}