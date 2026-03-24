import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';
import { TICKET_STATUS } from '../constants/ticket.constants';
import { TicketsActorDto } from './actor.dto';
import { TicketsRequestMetaDto } from './request-meta.dto';

export class TicketsChangeStatusDto {
  @Type(() => Number)
  @IsInt()
  ticketId: number;

  @IsString()
  @IsIn(Object.values(TICKET_STATUS))
  newStatus: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(3)
  comment: string;

  @ValidateNested()
  @Type(() => TicketsActorDto)
  currentUser: TicketsActorDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => TicketsRequestMetaDto)
  requestMeta?: TicketsRequestMetaDto;
}
