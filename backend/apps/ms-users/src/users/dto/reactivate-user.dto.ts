import { IsInt } from 'class-validator';

export class UsersReactivateUserDto {
  @IsInt()
  userId: number;
}