import { IsInt, IsString, MaxLength, MinLength } from 'class-validator';

export class UsersDeactivateUserDto {
  @IsInt()
  userId: number;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason: string;
}