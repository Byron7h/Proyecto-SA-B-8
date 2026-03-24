import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

const TICKET_TYPES = [
  'SUPPORT',
  'ORDER',
  'INVENTORY',
  'QUALITY',
  'MAINTENANCE',
  'GENERAL_QUERY',
] as const;

const TICKET_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const;

export class TicketsCreateDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsIn(TICKET_TYPES)
  type: string;

  @IsString()
  @IsIn(TICKET_PRIORITIES)
  priority: string;
}

export class TicketsListMineDto {
  @IsOptional()
  @IsString()
  @IsIn(TICKET_STATUSES)
  status?: string;

  @IsOptional()
  @IsString()
  @IsIn(TICKET_TYPES)
  type?: string;

  @IsOptional()
  @IsString()
  @IsIn(TICKET_PRIORITIES)
  priority?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}

export class TicketsListAdminDto extends TicketsListMineDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  assigneeUserId?: number;

  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @IsOptional()
  @IsDateString()
  toDate?: string;
}

export class TicketsAssignDto {
  @Type(() => Number)
  @IsInt()
  assigneeUserId: number;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  comment: string;
}

export class TicketsChangeStatusDto {
  @IsString()
  @IsIn(TICKET_STATUSES)
  newStatus: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  comment: string;
}

export class TicketsCloseDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  comment: string;
}

export class TicketsAddCommentDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  comment: string;
}
