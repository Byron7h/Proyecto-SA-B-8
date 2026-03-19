import { IsOptional, IsString } from 'class-validator';

export class UsersListUserOptionsDto {
  @IsOptional()
  @IsString()
  rol?: string;

  @IsOptional()
  @IsString()
  estado?: string;
}
