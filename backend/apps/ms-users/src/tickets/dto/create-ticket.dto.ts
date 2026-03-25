import { Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import {
  TICKET_PRIORITY,
  TICKET_TYPE,
  type TicketPriority,
  type TicketType,
} from '../constants/ticket.constants';
import { TicketsActorDto } from './actor.dto';
import { TicketsRequestMetaDto } from './request-meta.dto';

export class TicketsCreateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  title: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsString()
  @IsIn(Object.values(TICKET_TYPE))
  type: TicketType;

  @IsString()
  @IsIn(Object.values(TICKET_PRIORITY))
  priority: TicketPriority;

  @ValidateNested()
  @Type(() => TicketsActorDto)
  currentUser: TicketsActorDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TicketsRequestMetaDto)
  requestMeta?: TicketsRequestMetaDto;
}
