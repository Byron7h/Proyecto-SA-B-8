import { Type } from 'class-transformer';
import { IsInt, ValidateNested } from 'class-validator';
import { TicketsActorDto } from './actor.dto';

export class TicketsListCommentsDto {
  @Type(() => Number)
  @IsInt()
  ticketId: number;

  @ValidateNested()
  @Type(() => TicketsActorDto)
  currentUser: TicketsActorDto;
}
