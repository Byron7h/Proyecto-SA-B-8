import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class AssignBatchDto {
  @IsInt()
  @Min(1)
  batchReferenceId: number;

  @IsInt()
  @Min(1)
  operatorId: number;

  @IsInt()
  @Min(1)
  performedBy: number;

  @IsOptional()
  @IsString()
  comment?: string;
}
