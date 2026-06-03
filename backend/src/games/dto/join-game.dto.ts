import { IsString, IsIn, IsOptional, Length } from 'class-validator';

export class JoinGameDto {
  @IsString() @Length(6, 6) code: string;
  @IsOptional() @IsString() playerName?: string;
  @IsOptional() @IsString() avatarUrl?: string;
  @IsOptional() @IsIn(['M', 'F']) gender?: 'M' | 'F';
}
