import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum QualityStatus {
  PENDING = 'PENDING',
  ANALYZING = 'ANALYZING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RELEASED = 'RELEASED',
}

export enum QualityDecision {
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export class ListQualityBatchesQueryDto {
  @IsOptional()
  @IsEnum(QualityStatus)
  status?: QualityStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  assignedTo?: number;
}

export class AssignQualityBatchDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  performedBy: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  operatorId: number;

  @IsOptional()
  @IsString()
  comment?: string;
}

export class AnalyzeQualityBatchDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  analystId: number;

  @IsEnum(QualityDecision)
  decision: QualityDecision;

  @IsOptional()
  @IsString()
  analysisType?: string;

  @IsOptional()
  @IsObject()
  results?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  comments?: string;

  @IsOptional()
  @IsBoolean()
  skipAssignmentCheck?: boolean;
}

export class ReleaseQualityBatchDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  performedBy: number;

  @IsOptional()
  @IsString()
  comment?: string;
}

export class ListQualityLogsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  batchReferenceId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  performedBy?: number;

  @IsOptional()
  @IsString()
  action?: string;

  @IsOptional()
  @IsEnum(QualityStatus)
  status?: QualityStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}
