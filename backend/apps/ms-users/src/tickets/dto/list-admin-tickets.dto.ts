import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { TICKET_PRIORITY, TICKET_STATUS } from '../constants/ticket.constants';
import { TicketsActorDto } from './actor.dto';

export class TicketsListAdminDto {
  @ValidateNested()
  @Type(() => TicketsActorDto)
  currentUser: TicketsActorDto;

  @IsOptional()
  @IsString()
  @IsIn(Object.values(TICKET_STATUS))
  status?: string;

  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsString()
  incident?: string;

  @IsOptional()
  @IsString()
  @IsIn(Object.values(TICKET_PRIORITY))
  priority?: string;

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
