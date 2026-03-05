import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { QualityDecision } from '../../constants/quality-status.constants';

export class AnalyzeBatchDto {
  @IsInt()
  @Min(1)
  batchReferenceId: number;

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
