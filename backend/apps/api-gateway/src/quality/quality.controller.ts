import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { mapRpcError } from '../common/utils/rpc-error.util';
import { MS_QUALITY_SERVICE } from '../config/services';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { SYSTEM_ROLES } from '../auth/constants/roles.constants';
import {
  AnalyzeQualityBatchDto,
  AssignQualityBatchDto,
  ListQualityBatchesQueryDto,
  ListQualityLogsQueryDto,
  ReleaseQualityBatchDto,
} from './dto/quality.dto';

@Controller('quality')
@UseGuards(AuthGuard, RolesGuard)
export class QualityController {
  constructor(
    @Inject(MS_QUALITY_SERVICE)
    private readonly msQualityClient: ClientProxy,
  ) {}

  @Roles(
    SYSTEM_ROLES.ADMIN,
    SYSTEM_ROLES.SUPERVISOR_QC,
    SYSTEM_ROLES.OPERATOR_QC,
  )
  @Get('batches')
  listBatches(@Query() query: ListQualityBatchesQueryDto) {
    return this.forward('quality.batches.list', {
      status: query.status,
      assignedTo: query.assignedTo,
    });
  }

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_QC)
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

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.OPERATOR_QC)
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

  @Roles(SYSTEM_ROLES.ADMIN, SYSTEM_ROLES.SUPERVISOR_QC)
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

  @Roles(SYSTEM_ROLES.ADMIN)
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