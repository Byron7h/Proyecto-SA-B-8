import { IsInt, IsString } from 'class-validator';

export class TicketsActorDto {
  @IsInt()
  id: number;

  @IsString()
  rol: string;
}
